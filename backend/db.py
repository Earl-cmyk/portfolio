"""Database tables. Table and column names match the previous Drizzle schema,
so an existing PostgreSQL database keeps working without a migration.

Each column's `key` is the camelCase name used by the API, so rows serialize directly.
"""
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import (
    JSON, Boolean, Column, DateTime, ForeignKey, Integer, MetaData, Numeric, String, Table, Text,
    create_engine, event, func, select,
)
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.engine import URL
from sqlalchemy.types import TypeDecorator

from .config import DATA_DIR, env


def utcnow() -> datetime:
    # Stored as naive UTC in `timestamp` columns, the same as before.
    return datetime.now(timezone.utc).replace(tzinfo=None)


def iso(value: datetime) -> str:
    """Same format as JavaScript's Date.toISOString()."""
    return value.strftime("%Y-%m-%dT%H:%M:%S.") + f"{value.microsecond // 1000:03d}Z"


class Price(TypeDecorator):
    """NUMERIC(10,2) on PostgreSQL, text on SQLite; always a string like "12.50"."""

    impl = String
    cache_ok = True

    def load_dialect_impl(self, dialect):
        impl = Numeric(10, 2) if dialect.name == "postgresql" else String(20)
        return dialect.type_descriptor(impl)

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        return Decimal(value) if dialect.name == "postgresql" else str(value)

    def process_result_value(self, value, dialect):
        return None if value is None else f"{Decimal(str(value)):.2f}"


def database_url():
    url = env("DATABASE_URL")
    if url:
        for prefix in ("postgres://", "postgresql://"):
            if url.startswith(prefix):
                return "postgresql+psycopg://" + url[len(prefix):]
        return url
    if env("SQL_HOST"):  # the variables the Node server used
        return URL.create(
            "postgresql+psycopg",
            username=env("SQL_USER") or None,
            password=env("SQL_PASSWORD") or None,
            host=env("SQL_HOST"),
            database=env("SQL_DB_NAME") or None,
        )
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return f"sqlite:///{DATA_DIR / 'jalfris.db'}"


engine = create_engine(database_url(), pool_pre_ping=True)
metadata = MetaData()
if engine.dialect.name == "sqlite":
    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(connection, _record):
        connection.execute("PRAGMA foreign_keys=ON")

JSONType = JSON().with_variant(postgresql.JSONB(), "postgresql")


def col(name, key, type_, default=None, **kw):
    """NOT NULL column by default; `default` applies both in Python and in the DDL."""
    kw.setdefault("nullable", False)
    if default is not None:
        kw["default"] = default
        if isinstance(default, bool):
            kw["server_default"] = "true" if default else "false"
        elif isinstance(default, (str, int)):
            kw["server_default"] = str(default)
    return Column(name, type_, key=key, **kw)


def text_(name, key, default=None, **kw):
    return col(name, key, Text, default, **kw)


def pk(autoincrement=True):
    return Column("id", Integer, primary_key=True, autoincrement=autoincrement)


def stamp(name, key):
    return Column(name, DateTime, key=key, nullable=False, default=utcnow, server_default=func.now())


def stamps():
    return stamp("created_at", "createdAt"), stamp("updated_at", "updatedAt")


def published(default=True):
    return (col("is_published", "isPublished", Boolean, default),
            col("sort_order", "sortOrder", Integer, 0))


admin_users = Table(
    "admin_users", metadata, pk(),
    text_("uid", "uid", unique=True), text_("email", "email"), text_("role", "role", "viewer"),
    stamp("created_at", "createdAt"),
)

admin_config = Table(
    "admin_config", metadata, pk(autoincrement=False),
    text_("pin_hash", "pinHash", nullable=True), text_("pin_salt", "pinSalt", nullable=True),
    stamp("updated_at", "updatedAt"),
)

admin_sessions = Table(
    "admin_sessions", metadata, pk(),
    text_("token_hash", "tokenHash", unique=True), text_("auth_method", "authMethod"),
    text_("label", "label"), col("expires_at", "expiresAt", DateTime),
    stamp("created_at", "createdAt"),
)

profile_settings = Table(
    "profile_settings", metadata, pk(autoincrement=False),
    text_("brand_name", "brandName"), text_("full_name", "fullName"),
    text_("headline", "headline"), text_("subheadline", "subheadline"),
    text_("status_text", "statusText"), text_("availability_label", "availabilityLabel"),
    text_("availability_state", "availabilityState", "available"),
    col("roles", "roles", JSONType, default=list),
    text_("bio", "bio"), text_("education_institution", "educationInstitution"),
    text_("education_program", "educationProgram"), text_("education_note", "educationNote", ""),
    text_("technical_background", "technicalBackground"),
    text_("ojt_organization", "ojtOrganization"), text_("ojt_role", "ojtRole"),
    text_("ojt_summary", "ojtSummary"), text_("ojt_media_url", "ojtMediaUrl", ""),
    text_("avatar_url", "avatarUrl", ""), text_("email", "email", ""),
    text_("phone_public", "phonePublic", ""),
    col("social_links", "socialLinks", JSONType, default=list),
    stamp("updated_at", "updatedAt"),
)

projects = Table(
    "projects", metadata, pk(),
    text_("title", "title"), text_("slug", "slug"), text_("summary", "summary"),
    text_("description", "description"), text_("category", "category"),
    col("technologies", "technologies", JSONType, default=list),
    text_("image_url", "imageUrl", ""), text_("live_url", "liveUrl", ""),
    text_("repo_url", "repoUrl", ""), text_("dev_status", "devStatus", "In Development"),
    text_("role_notes", "roleNotes", ""), col("is_featured", "isFeatured", Boolean, False),
    *published(), *stamps(),
)

expertise_items = Table(
    "expertise_items", metadata, pk(),
    text_("category", "category"), text_("title", "title"), text_("description", "description", ""),
    text_("level_label", "levelLabel", ""), text_("evidence_text", "evidenceText", ""),
    Column("related_project_id", Integer, ForeignKey("projects.id", ondelete="SET NULL"),
           key="relatedProjectId"),
    *published(), *stamps(),
)

creative_works = Table(
    "creative_works", metadata, pk(),
    text_("category", "category"), text_("title", "title"), text_("description", "description", ""),
    text_("thumbnail_url", "thumbnailUrl", ""), text_("external_url", "externalUrl", ""),
    text_("file_url", "fileUrl", ""), text_("file_name", "fileName", ""),
    text_("work_date", "workDate", ""), text_("publication_status", "publicationStatus", "Draft"),
    text_("audience_note", "audienceNote", ""),
    *published(False), *stamps(),
)

services = Table(
    "services", metadata, pk(),
    text_("title", "title"), text_("category", "category"), text_("description", "description"),
    text_("starting_price", "startingPrice", ""),
    text_("availability", "availability", "Open for inquiry"),
    text_("requirements", "requirements", ""),
    *published(), *stamps(),
)

components_catalog = Table(
    "components_catalog", metadata, pk(),
    text_("name", "name"), text_("category", "category"), text_("specification", "specification", ""),
    Column("unit_price", Price, key="unitPrice"), text_("currency", "currency", "PHP"),
    text_("stock_status", "stockStatus", "Verify availability"),
    Column("stock_qty", Integer, key="stockQty"), text_("notes", "notes", ""),
    *published(), *stamps(),
)

calendar_events = Table(
    "calendar_events", metadata, pk(),
    text_("title", "title"), text_("event_date", "eventDate"), text_("end_date", "endDate", ""),
    text_("status", "status", "available"), text_("public_summary", "publicSummary", ""),
    text_("private_notes", "privateNotes", ""), col("is_public", "isPublic", Boolean, True),
    *stamps(),
)

inquiries = Table(
    "inquiries", metadata, pk(),
    text_("reference_code", "referenceCode", unique=True),
    text_("inquiry_type", "inquiryType", "commission"),
    text_("client_name", "clientName"), text_("client_email", "clientEmail"),
    text_("service_category", "serviceCategory"), text_("project_description", "projectDescription"),
    text_("budget_range", "budgetRange", ""), text_("desired_deadline", "desiredDeadline", ""),
    text_("reference_links", "referenceLinks", ""), text_("status", "status", "new"),
    stamp("created_at", "createdAt"),
)

references_list = Table(
    "references_list", metadata, pk(),
    text_("name", "name"), text_("designation", "designation"), text_("organization", "organization"),
    text_("contact_details", "contactDetails", ""),
    col("contact_permitted", "contactPermitted", Boolean, False),
    text_("relationship_context", "relationshipContext", ""), text_("letter_url", "letterUrl", ""),
    *published(False), *stamps(),
)

uploaded_files = Table(
    "uploaded_files", metadata, pk(),
    text_("stored_name", "storedName", unique=True), text_("original_name", "originalName"),
    text_("mime_type", "mimeType"), col("size_bytes", "sizeBytes", Integer),
    text_("category", "category", "general"), text_("public_url", "publicUrl"),
    stamp("created_at", "createdAt"),
)

monthly_reviews = Table(
    "monthly_reviews", metadata, pk(),
    text_("review_month", "reviewMonth", unique=True),
    col("checklist", "checklist", JSONType, default=list), text_("notes", "notes", ""),
    Column("completed_at", DateTime, key="completedAt"),
    stamp("updated_at", "updatedAt"),
)


def camel(name: str) -> str:
    """Column name to API name: updated_at -> updatedAt."""
    head, *rest = name.split("_")
    return head + "".join(part[:1].upper() + part[1:] for part in rest)


def serialize(row) -> dict:
    return {camel(k): iso(v) if isinstance(v, datetime) else v for k, v in row._mapping.items()}


def fetch(statement) -> list[dict]:
    with engine.connect() as conn:
        return [serialize(r) for r in conn.execute(statement)]


def fetch_one(statement) -> dict | None:
    rows = fetch(statement.limit(1))
    return rows[0] if rows else None


def write(statement) -> list[dict]:
    """Run an insert/update/delete; returns rows when the statement has RETURNING."""
    with engine.begin() as conn:
        result = conn.execute(statement)
        return [serialize(r) for r in result] if result.returns_rows else []


def insert(table):
    """Dialect-specific insert, for ON CONFLICT support."""
    return (postgresql if engine.dialect.name == "postgresql" else sqlite).insert(table)
