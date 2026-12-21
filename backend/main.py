"""Flask application for the JALFRIS portfolio API and built React frontend."""
import logging
from pathlib import Path
from types import SimpleNamespace
from flask import Flask, jsonify, request, send_from_directory
from sqlalchemy import delete, select, update
from werkzeug.utils import secure_filename

from . import db
from .config import DIST_DIR, UPLOADS_DIR, PORT, env
from .seed import init_database
from .web import ApiError, guard, parse, positive_id
from .logic import sanitize_external_url, slugify_title, is_allowed_upload_filename
from . import public, admin, auth, schemas

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 11 * 1024 * 1024
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
init_database()

@app.errorhandler(ApiError)
def api_error(exc):
    return jsonify(exc.body), exc.status

@app.errorhandler(413)
def too_large(_exc):
    return jsonify({"error": "File too large"}), 413

@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["X-Frame-Options"] = "SAMEORIGIN"
    return response

def body():
    value = request.get_json(silent=True)
    if not isinstance(value, dict):
        raise ApiError(400, "A JSON object is required.")
    return value

def flask_request_adapter():
    return SimpleNamespace(client=SimpleNamespace(host=request.remote_addr or "unknown"), headers=request.headers)

def admin_session():
    return auth.require_admin(flask_request_adapter())

def protected(fn):
    from functools import wraps
    @wraps(fn)
    def wrapped(*args, **kwargs):
        admin_session()
        return fn(*args, **kwargs)
    return wrapped

@app.get("/api/health")
def health(): return jsonify(status="ok", backend="flask")

@app.get("/api/public/portfolio")
def portfolio(): return jsonify(public.portfolio())

@app.post("/api/inquiries")
def create_inquiry():
    result = public.create_inquiry(body())
    return jsonify(result), 201

@app.get("/api/admin/auth/status")
def auth_status(): return jsonify(auth.auth_status())

@app.post("/api/admin/auth/claim")
def auth_claim():
    result = auth.claim(flask_request_adapter(), body())
    return jsonify(result), 201

@app.post("/api/admin/auth/login")
def auth_login(): return jsonify(auth.login(flask_request_adapter(), body()))

@app.post("/api/admin/auth/google")
def auth_google(): return jsonify(auth.google_login(body()))

@app.post("/api/admin/auth/logout")
def auth_logout(): return jsonify(auth.logout(admin_session()))

@app.post("/api/admin/auth/change-pin")
def auth_change_pin(): return jsonify(auth.change_pin(admin_session(), body()))

@app.get("/api/admin/me")
def auth_me(): return jsonify(auth.me(admin_session()))

@app.get("/api/admin/bootstrap")
@protected
def bootstrap(): return jsonify(admin.bootstrap())

@app.put("/api/admin/profile")
@protected
def profile_update(): return jsonify(admin.update_profile(body()))

CRUD = {
    "projects": (db.projects, schemas.Project, admin.clean_project, "project"),
    "creative": (db.creative_works, schemas.Creative, admin.clean_urls("thumbnailUrl", "externalUrl", "fileUrl"), "creative work"),
    "expertise": (db.expertise_items, schemas.Expertise, lambda x:x, "expertise item"),
    "services": (db.services, schemas.Service, lambda x:x, "service"),
    "components": (db.components_catalog, schemas.Component, admin.clean_component, "component"),
    "calendar": (db.calendar_events, schemas.CalendarEntry, lambda x:x, "calendar entry"),
    "references": (db.references_list, schemas.Reference, admin.clean_urls("letterUrl"), "reference"),
}

def register_content_routes(path, table, schema, clean, noun):
    def create():
        values = clean(parse(schema, body(), f"Invalid {noun} payload.").model_dump())
        with guard(f"Failed to create {noun}."):
            [item] = db.write(db.insert(table).values(**values).returning(*table.c))
            return jsonify(item=item), 201
    def edit(item_id):
        row_id = positive_id(item_id)
        values = clean(parse(schema, body(), f"Invalid {noun} payload.").model_dump())
        with guard(f"Failed to update {noun}."):
            found = db.write(update(table).where(table.c.id == row_id).values(**values, updatedAt=db.utcnow()).returning(*table.c))
            if not found: raise ApiError(404, f"{noun.capitalize()} not found.")
            return jsonify(item=found[0])
    def remove(item_id):
        with guard(f"Failed to delete {noun}."):
            db.write(delete(table).where(table.c.id == positive_id(item_id)))
            return jsonify(ok=True)
    app.add_url_rule(f"/api/admin/{path}", f"create_{path}", protected(create), methods=["POST"])
    app.add_url_rule(f"/api/admin/{path}/<item_id>", f"edit_{path}", protected(edit), methods=["PUT"])
    app.add_url_rule(f"/api/admin/{path}/<item_id>", f"delete_{path}", protected(remove), methods=["DELETE"])

for path, (table, schema, clean, noun) in CRUD.items(): register_content_routes(path, table, schema, clean, noun)

@app.patch("/api/admin/inquiries/<item_id>")
@protected
def update_inquiry(item_id):
    status = body().get("status")
    if status not in ("new", "reviewed", "replied", "archived"): raise ApiError(400, "Invalid inquiry status update.")
    table = db.inquiries
    rows = db.write(update(table).where(table.c.id == positive_id(item_id)).values(status=status).returning(*table.c))
    if not rows: raise ApiError(404, "Inquiry not found.")
    return jsonify(item=rows[0])

@app.delete("/api/admin/inquiries/<item_id>")
@protected
def remove_inquiry(item_id):
    db.write(delete(db.inquiries).where(db.inquiries.c.id == positive_id(item_id)))
    return jsonify(ok=True)

@app.post("/api/admin/upload")
@protected
def upload():
    from uuid import uuid4
    from pathlib import Path
    file = request.files.get("file")
    if not file or not file.filename: raise ApiError(400, "No file selected.")
    if not is_allowed_upload_filename(file.filename): raise ApiError(400, "Unsupported file type.")
    content = file.read(10 * 1024 * 1024 + 1)
    if len(content) > 10 * 1024 * 1024: raise ApiError(400, "File too large.")
    suffix = Path(secure_filename(file.filename)).suffix.lower()
    stored = f"{uuid4()}{suffix}"
    (UPLOADS_DIR / stored).write_bytes(content)
    table = db.uploaded_files
    [record] = db.write(db.insert(table).values(storedName=stored, originalName=secure_filename(file.filename)[:200], mimeType=file.mimetype, sizeBytes=len(content), category=(request.form.get("category") or "general")[:60], publicUrl=f"/uploads/{stored}").returning(*table.c))
    return jsonify(file=record), 201

@app.delete("/api/admin/files/<item_id>")
@protected
def delete_upload(item_id):
    rows = db.write(delete(db.uploaded_files).where(db.uploaded_files.c.id == positive_id(item_id)).returning(*db.uploaded_files.c))
    for row in rows: (UPLOADS_DIR / Path(row["storedName"]).name).unlink(missing_ok=True)
    return jsonify(ok=True)

@app.get("/uploads/<path:stored_name>")
def uploaded(stored_name):
    target = (UPLOADS_DIR / stored_name).resolve()
    if not target.is_relative_to(UPLOADS_DIR.resolve()) or not target.is_file(): raise ApiError(404, "File not found.")
    return send_from_directory(UPLOADS_DIR, stored_name, as_attachment=target.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"))

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def site(path):
    if path == "api" or path.startswith("api/"): raise ApiError(404, "Not found.")
    target = (DIST_DIR / path).resolve() if path else DIST_DIR / "index.html"
    if not target.is_relative_to(DIST_DIR.resolve()) or not target.is_file(): target = DIST_DIR / "index.html"
    if not target.is_file(): raise ApiError(404, "Website build missing. Run npm run build.")
    return send_from_directory(DIST_DIR, target.relative_to(DIST_DIR).as_posix())

if __name__ == "__main__": app.run(host=env("HOST", "0.0.0.0"), port=PORT, debug=env("RELOAD") == "1")
