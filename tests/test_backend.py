import os
import tempfile

tmp = tempfile.mkdtemp()
# Set before importing the app, so a local .env cannot point tests at real data.
os.environ.update(DATA_DIR=tmp, UPLOADS_DIR=f"{tmp}/uploads", DATABASE_URL="", SQL_HOST="",
                  ADMIN_PIN="", OWNER_EMAIL="", TRUST_PROXY="")

import pytest
from fastapi.testclient import TestClient

from backend import auth
from backend.logic import sanitize_external_url
from backend.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def headers(client):
    r = client.post("/api/admin/auth/claim", json={"pin": "test-passcode"})
    assert r.status_code == 201
    return {"Authorization": f"Bearer {r.json()['session']['token']}"}


def test_public_portfolio_hides_private_details(client):
    data = client.get("/api/public/portfolio").json()
    assert data["profile"]["fullName"] == "Earl Jhon D. Dimla"
    assert data["projects"]
    assert all("privateNotes" not in e for e in data["calendarEvents"])
    assert any(e["publicSummary"] == "Reserved schedule block" for e in data["calendarEvents"])


def test_admin_routes_require_sign_in(client):
    assert client.get("/api/admin/bootstrap").status_code == 401
    assert client.post("/api/admin/upload", files={"file": ("a.pdf", b"x", "application/pdf")}).status_code == 401
    assert client.delete("/api/admin/projects/1").status_code == 401


def test_crud_and_price_format(client, headers):
    body = {"name": "Resistor", "category": "Passive", "unitPrice": "2.5"}
    item = client.post("/api/admin/components", json=body, headers=headers).json()["item"]
    assert item["unitPrice"] == "2.50"
    url = f"/api/admin/components/{item['id']}"
    assert client.put(url, json={**body, "name": "R2"}, headers=headers).json()["item"]["name"] == "R2"
    assert client.delete(url, headers=headers).json() == {"ok": True}
    assert client.put(url, json=body, headers=headers).status_code == 404


def test_every_admin_section_loads(client, headers):
    r = client.get("/api/admin/bootstrap", headers=headers)
    assert r.status_code == 200 and r.json()["summary"]["totalProjects"] > 0


def test_inquiry(client):
    bad = client.post("/api/inquiries", json={})
    assert bad.status_code == 400 and "clientEmail" in bad.json()["fields"]
    ok = client.post("/api/inquiries", json={
        "clientName": "Maria", "clientEmail": "m@example.com", "serviceCategory": "Web",
        "projectDescription": "A clean responsive website."})
    assert ok.status_code == 201 and ok.json()["inquiry"]["referenceCode"].startswith("JLF-")


def test_uploads(client, headers):
    r = client.post("/api/admin/upload", headers=headers,
                    files={"file": ("../../cv.pdf", b"%PDF", "application/pdf")})
    record = r.json()["file"]
    assert record["originalName"] == "cv.pdf"
    served = client.get(record["publicUrl"])
    assert served.content == b"%PDF" and "attachment" in served.headers["content-disposition"]
    assert client.post("/api/admin/upload", headers=headers,
                       files={"file": ("x.php", b"x", "text/plain")}).status_code == 400
    huge = {"file": ("big.pdf", b"0" * (11 * 1024 * 1024 + 1), "application/pdf")}
    assert client.post("/api/admin/upload", headers=headers, files=huge).status_code == 413


def test_google_sign_in_needs_an_authorized_account(client, monkeypatch):
    claims = {"sub": "u1", "email": "me@example.com", "email_verified": True, "exp": 4102444800}
    monkeypatch.setattr(auth, "verify_google_token", lambda _t: claims)
    # No OWNER_EMAIL and no admins yet: a stranger must not get in.
    assert client.post("/api/admin/auth/google", json={"idToken": "t"}).status_code == 403
    monkeypatch.setenv("OWNER_EMAIL", "me@example.com")
    assert client.post("/api/admin/auth/google", json={"idToken": "t"}).status_code == 200


def test_urls_and_paths(client):
    for bad in ("javascript:alert(1)", "//evil.com", "/\\evil.com", "data:text/html,x"):
        assert sanitize_external_url(bad) == ""
    assert sanitize_external_url("http://Example.com") == "http://example.com/"
    assert b"uvicorn" not in client.get("/..%2frun.py").content
    assert client.get("/api/nope").status_code == 404


def test_login_rate_limit(client, headers):
    codes = [client.post("/api/admin/auth/login", json={"pin": "wrong-pin"},
                         headers={"X-Forwarded-For": f"9.9.9.{i}"}).status_code for i in range(9)]
    assert codes[-1] == 429
