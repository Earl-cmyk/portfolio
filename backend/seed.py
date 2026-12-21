"""Creates missing tables and fills empty ones with the starter content."""
import json
import threading
from datetime import datetime, timedelta
from pathlib import Path

from sqlalchemy import insert as sql_insert, select

from . import db

SEED = json.loads((Path(__file__).parent / "seed_data.json").read_text(encoding="utf-8"))
_lock = threading.Lock()


def calendar_seed(now: datetime | None = None) -> list[dict]:
    now = now or datetime.now()

    def day(offset: int) -> str:
        return (now + timedelta(days=offset)).strftime("%Y-%m-%d")

    keys = ("title", "eventDate", "endDate", "status", "publicSummary", "privateNotes", "isPublic")
    rows = [
        ("Consultation Window", day(2), "", "consultation",
         "Open for brief project scoping and technical inquiries.",
         "Edit or remove this sample entry in JALFRIS CONTROL.", True),
        ("Available for Commissions", day(5), day(7), "available",
         "Open schedule block for web, Python, or IT support tasks.",
         "Editable availability block.", True),
        ("Academic Schedule", now.strftime("%Y-%m-15"), "", "busy", "Reserved academic block.",
         "Internal reminder visible only inside JALFRIS CONTROL.", False),
    ]
    return [dict(zip(keys, r)) for r in rows]


def init_database() -> None:
    db.metadata.create_all(db.engine)  # only creates tables that do not exist
    published = {"isPublished": True}
    plan = [
        (db.projects, SEED["projects"]),
        (db.expertise_items,
         [{**x, "levelLabel": "", "evidenceText": "", **published} for x in SEED["expertise"]]),
        (db.services, [{**x, **published} for x in SEED["services"]]),
        (db.components_catalog, [{**x, **published} for x in SEED["components"]]),
        (db.creative_works, SEED["creativeWorks"]),
        (db.calendar_events, calendar_seed()),
    ]
    with _lock, db.engine.begin() as conn:
        conn.execute(db.insert(db.profile_settings).values(SEED["profile"]).on_conflict_do_nothing())
        for table, rows in plan:
            if conn.execute(select(table.c.id).limit(1)).first() is None:
                for row in rows:  # one at a time: rows may omit different optional fields
                    conn.execute(sql_insert(table).values(row))
