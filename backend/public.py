"""Unauthenticated routes: portfolio data and inquiry submission."""
import secrets
import time

from fastapi import APIRouter, Depends
from sqlalchemy import select

from . import db
from .web import ApiError, guard, json_body
from .logic import redact_calendar_event, sanitize_external_url, validate_inquiry
from .seed import SEED

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/public/portfolio")
def portfolio():
    with guard("Unable to load portfolio data right now."):
        def visible(table, *order):
            return db.fetch(select(table).where(table.c.isPublished.is_(True)).order_by(*order))

        p, e, w = db.projects.c, db.expertise_items.c, db.creative_works.c
        s, c = db.services.c, db.components_catalog.c
        r, cal = db.references_list.c, db.calendar_events.c

        profile = db.fetch_one(select(db.profile_settings).where(db.profile_settings.c.id == 1))
        projects = visible(db.projects, p.sortOrder, p.updatedAt.desc())
        works = visible(db.creative_works, w.sortOrder, w.updatedAt.desc())
        services = visible(db.services, s.sortOrder, s.id)
        events = db.fetch(select(db.calendar_events).order_by(cal.eventDate, cal.id))
        refs = visible(db.references_list, r.sortOrder, r.id)

        updates = [
            {"kind": kind, "title": row["title"], "date": row["updatedAt"]}
            for kind, rows in (("Project", projects), ("Creative Work", works),
                               ("Service", services[:2]))
            for row in rows
        ]
        return {
            "profile": profile or SEED["profile"],
            "projects": projects,
            "expertise": visible(db.expertise_items, e.sortOrder, e.id),
            "creativeWorks": works,
            "services": services,
            "components": visible(db.components_catalog, c.sortOrder, c.id),
            "calendarEvents": [redact_calendar_event(ev) for ev in events],
            "references": [
                {**ref,
                 "contactDetails": ref["contactDetails"] if ref["contactPermitted"] else "",
                 "letterUrl": sanitize_external_url(ref["letterUrl"])}
                for ref in refs
            ],
            "recentUpdates": sorted(updates, key=lambda u: u["date"], reverse=True)[:5],
        }


def base36(number: int) -> str:
    digits, out = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ", ""
    while number:
        number, rem = divmod(number, 36)
        out = digits[rem] + out
    return out or "0"


@router.post("/inquiries", status_code=201)
def create_inquiry(body: dict = Depends(json_body)):
    def field(name: str) -> str:
        value = body.get(name)
        return "" if value is None else str(value).strip()

    kind = body.get("inquiryType")
    name, email = field("clientName"), field("clientEmail")
    category, description = field("serviceCategory"), field("projectDescription")
    links = field("referenceLinks")[:1000]
    errors = validate_inquiry(name, email, category, description, links)
    if errors:
        raise ApiError(400, "Please correct the highlighted fields.", fields=errors)

    with guard("Could not save your inquiry right now. Please try again."):
        t = db.inquiries
        code = f"JLF-{base36(int(time.time() * 1000))[-5:]}-{secrets.token_hex(2).upper()}"
        [created] = db.write(
            db.insert(t).values(
                referenceCode=code,
                inquiryType=kind if kind in ("hire", "component") else "commission",
                clientName=name[:140],
                clientEmail=email[:180],
                serviceCategory=category[:140],
                projectDescription=description[:4000],
                budgetRange=field("budgetRange")[:120],
                desiredDeadline=field("desiredDeadline")[:60],
                referenceLinks=links,
                status="new",
            ).returning(t.c.id, t.c.referenceCode, t.c.inquiryType, t.c.createdAt)
        )
        return {"confirmed": True, "inquiry": created}
