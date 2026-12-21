"""Protected CMS routes. Every route here requires an administrator session."""
import uuid
from decimal import Decimal, InvalidOperation
from pathlib import Path

from fastapi import APIRouter, Depends, Request
from sqlalchemy import delete, select, update
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

from . import db, schemas
from .auth import require_admin
from .config import UPLOADS_DIR
from .web import ApiError, guard, json_body, parse, positive_id
from .logic import is_allowed_upload_filename, sanitize_external_url, slugify_title
from .seed import SEED

router = APIRouter(prefix="/api/admin", dependencies=[Depends(require_admin)])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_MIME_TYPES = {
    "image/png", "image/jpeg", "image/webp", "application/pdf", "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain", "text/markdown",
}


@router.get("/bootstrap")
def bootstrap():
    with guard("Unable to load dashboard data."):
        def rows(table, *order):
            return db.fetch(select(table).order_by(*order))

        p, e, w = db.projects.c, db.expertise_items.c, db.creative_works.c
        s, c = db.services.c, db.components_catalog.c
        cal, r = db.calendar_events.c, db.references_list.c

        projects = rows(db.projects, p.sortOrder, p.updatedAt.desc())
        expertise = rows(db.expertise_items, e.category, e.sortOrder)
        works = rows(db.creative_works, w.category, w.sortOrder, w.updatedAt.desc())
        services = rows(db.services, s.sortOrder, s.id)
        events = rows(db.calendar_events, cal.eventDate, cal.id)
        inquiry_rows = rows(db.inquiries, db.inquiries.c.createdAt.desc())

        content = [*projects, *works, *services, *expertise]
        dates = [x["updatedAt"] for x in (*projects, *works, *services, *events)]
        today = db.utcnow().strftime("%Y-%m-%d")
        profile = db.fetch_one(select(db.profile_settings).where(db.profile_settings.c.id == 1))
        return {
            "summary": {
                "totalPortfolioItems": len(content),
                "totalProjects": len(projects),
                "publishedContent": sum(bool(x["isPublished"]) for x in content),
                "draftContent": sum(not x["isPublished"] for x in content),
                "openInquiries": sum(i["status"] == "new" for i in inquiry_rows),
                "latestUpdate": max(dates, default=None),
                "upcomingCalendarCount": sum(x["eventDate"] >= today for x in events),
            },
            "profile": profile or SEED["profile"],
            "projects": projects,
            "expertise": expertise,
            "creativeWorks": works,
            "services": services,
            "components": rows(db.components_catalog, c.sortOrder, c.id),
            "calendarEvents": events,
            "inquiries": inquiry_rows,
            "references": rows(db.references_list, r.sortOrder, r.id),
            "files": rows(db.uploaded_files, db.uploaded_files.c.createdAt.desc()),
            "monthlyReviews": rows(db.monthly_reviews, db.monthly_reviews.c.reviewMonth.desc()),
        }


@router.put("/profile")
def update_profile(body: dict = Depends(json_body)):
    values = parse(schemas.Profile, body, "Invalid profile fields.").model_dump()
    links = [{**x, "url": sanitize_external_url(x["url"])} for x in values["socialLinks"]]
    values.update(
        socialLinks=[x for x in links if x["label"].strip() and x["url"]],
        ojtMediaUrl=sanitize_external_url(values["ojtMediaUrl"]),
        avatarUrl=sanitize_external_url(values["avatarUrl"]),
        updatedAt=db.utcnow(),
    )
    with guard("Failed to update profile."):
        t = db.profile_settings
        stmt = db.insert(t).values(id=1, **values)
        [saved] = db.write(stmt.on_conflict_do_update(index_elements=["id"], set_=values).returning(*t.c))
        return {"profile": saved}


def clean_urls(*fields):
    def apply(values: dict) -> dict:
        return {**values, **{f: sanitize_external_url(values[f]) for f in fields}}
    return apply


def clean_project(values: dict) -> dict:
    values = clean_urls("imageUrl", "liveUrl", "repoUrl")(values)
    return {**values, "slug": slugify_title(values["title"])}


def clean_component(values: dict) -> dict:
    price = None
    try:
        number = Decimal(values["unitPrice"] or "")
        if number.is_finite() and abs(number) < 100_000_000:  # NUMERIC(10,2)
            price = f"{number:.2f}"
    except InvalidOperation:
        pass
    return {**values, "unitPrice": price}


def register_crud(path, table, schema, noun, clean=lambda values: values, invalid=None, bad_id="Invalid ID."):
    """POST / PUT / DELETE for one content type."""
    invalid = invalid or f"Invalid {noun} payload."

    def create(body: dict = Depends(json_body)):
        values = clean(parse(schema, body, invalid).model_dump())
        with guard(f"Failed to create {noun}."):
            [item] = db.write(db.insert(table).values(**values).returning(*table.c))
            return {"item": item}

    def edit(item_id: str, body: dict = Depends(json_body)):
        row_id = positive_id(item_id, bad_id)
        values = clean(parse(schema, body, invalid).model_dump())
        with guard(f"Failed to update {noun}."):
            stmt = update(table).where(table.c.id == row_id)
            found = db.write(stmt.values(**values, updatedAt=db.utcnow()).returning(*table.c))
            if not found:
                raise ApiError(404, f"{noun.capitalize()} not found.")
            return {"item": found[0]}

    def remove(item_id: str):
        row_id = positive_id(item_id, bad_id)
        with guard(f"Failed to delete {noun}."):
            db.write(delete(table).where(table.c.id == row_id))
            return {"ok": True}

    router.add_api_route(f"/{path}", create, methods=["POST"], status_code=201, name=f"create_{path}")
    router.add_api_route(f"/{path}/{{item_id}}", edit, methods=["PUT"], name=f"update_{path}")
    router.add_api_route(f"/{path}/{{item_id}}", remove, methods=["DELETE"], name=f"delete_{path}")


register_crud("projects", db.projects, schemas.Project, "project", clean_project,
              bad_id="Invalid project ID.")
register_crud("creative", db.creative_works, schemas.Creative, "creative work",
              clean_urls("thumbnailUrl", "externalUrl", "fileUrl"))
register_crud("expertise", db.expertise_items, schemas.Expertise, "expertise item", invalid="Invalid expertise payload.")
register_crud("services", db.services, schemas.Service, "service")
register_crud("components", db.components_catalog, schemas.Component, "component", clean_component)
register_crud("calendar", db.calendar_events, schemas.CalendarEntry, "calendar entry", invalid="Invalid calendar entry.")
register_crud("references", db.references_list, schemas.Reference, "reference",
              clean_urls("letterUrl"))


@router.patch("/inquiries/{item_id}")
def update_inquiry(item_id: str, body: dict = Depends(json_body)):
    row_id = positive_id(item_id, "Invalid inquiry status update.")
    status = body.get("status")
    if status not in ("new", "reviewed", "replied", "archived"):
        raise ApiError(400, "Invalid inquiry status update.")
    with guard("Failed to update inquiry."):
        t = db.inquiries
        found = db.write(update(t).where(t.c.id == row_id).values(status=status).returning(*t.c))
        if not found:
            raise ApiError(404, "Inquiry not found.")
        return {"item": found[0]}


@router.delete("/inquiries/{item_id}")
def delete_inquiry(item_id: str):
    row_id = positive_id(item_id)
    with guard("Failed to delete inquiry."):
        db.write(delete(db.inquiries).where(db.inquiries.c.id == row_id))
        return {"ok": True}


@router.post("/monthly-reviews")
def save_review(body: dict = Depends(json_body)):
    data = parse(schemas.MonthlyReview, body, "Invalid monthly review data.").model_dump()
    now = db.utcnow()
    changes = {
        "checklist": data["checklist"],
        "notes": data["notes"],
        "completedAt": now if data["markComplete"] else None,
        "updatedAt": now,
    }
    with guard("Failed to save monthly review."):
        t = db.monthly_reviews
        first = {**changes, "checklist": data["checklist"] or SEED["monthlyChecklist"]}
        stmt = db.insert(t).values(reviewMonth=data["reviewMonth"], **first)
        [saved] = db.write(stmt.on_conflict_do_update(
            index_elements=[t.c.reviewMonth], set_=changes).returning(*t.c))
        return {"item": saved}


def store_upload(upload: UploadFile, category: str) -> dict:
    content = upload.file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise ApiError(400, "File too large")
    original = (upload.filename or "").replace("\\", "/").rsplit("/", 1)[-1]
    stored = f"{uuid.uuid4()}{Path(original).suffix.lower()}"
    (UPLOADS_DIR / stored).write_bytes(content)
    t = db.uploaded_files
    [record] = db.write(db.insert(t).values(
        storedName=stored, originalName=original[:200], mimeType=upload.content_type,
        sizeBytes=len(content), category=category[:60], publicUrl=f"/uploads/{stored}",
    ).returning(*t.c))
    return record


@router.post("/upload", status_code=201)
async def upload_file(request: Request):
    async with request.form(max_files=1, max_fields=5) as form:
        upload = form.get("file")
        if not isinstance(upload, UploadFile):
            raise ApiError(400, "No file selected.")
        if (not is_allowed_upload_filename(upload.filename or "")
                or upload.content_type not in ALLOWED_MIME_TYPES):
            raise ApiError(400, "Unsupported file type. Allowed: PNG, JPG, WEBP, PDF, DOC, DOCX, TXT, MD.")
        category = str(form.get("category") or "general")
        with guard("Failed to store uploaded file."):
            return {"file": await run_in_threadpool(store_upload, upload, category)}


@router.delete("/files/{item_id}")
def delete_file(item_id: str):
    row_id = positive_id(item_id)
    with guard("Failed to delete file."):
        t = db.uploaded_files
        for row in db.write(delete(t).where(t.c.id == row_id).returning(*t.c)):
            (UPLOADS_DIR / Path(row["storedName"]).name).unlink(missing_ok=True)
        return {"ok": True}
