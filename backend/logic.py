"""Server-side rules, ported from src/utils/portfolioLogic.ts."""
import re
from urllib.parse import quote, urlsplit, urlunsplit

ALLOWED_UPLOAD_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".pdf", ".doc", ".docx", ".txt", ".md"}
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
STATUS_LABELS = {
    "available": "Available", "busy": "Busy", "scheduled": "Scheduled",
    "deadline": "Deadline", "consultation": "Consultation Open",
}


def sanitize_external_url(raw: str | None) -> str:
    """Allow http(s) URLs and same-origin paths; everything else becomes ''."""
    value = (raw or "").strip()
    if not value or any(ord(c) < 32 for c in value):
        return ""
    if value.startswith("/"):
        # Browsers read "//host" and "/\host" as links to another site.
        return "" if value[1:2] in ("/", "\\") else value
    try:
        parts = urlsplit(value)
        port = parts.port  # raises ValueError on a bad port
    except ValueError:
        return ""
    scheme, host = parts.scheme.lower(), parts.hostname
    if scheme not in ("http", "https") or not host or re.search(r'[\s<>\\^|%"]', host):
        return ""
    netloc = f"[{host}]" if ":" in host else host
    if port is not None and port != {"http": 80, "https": 443}[scheme]:
        netloc += f":{port}"
    if "@" in parts.netloc:
        netloc = parts.netloc.rsplit("@", 1)[0] + "@" + netloc
    safe = "!$%&'()*+,-./:;=?@[]_~|\\^`{}"
    return urlunsplit((scheme, netloc, quote(parts.path or "/", safe=safe),
                       quote(parts.query, safe=safe), quote(parts.fragment, safe=safe + "#")))


def slugify_title(title: str) -> str:
    base = re.sub(r"[^a-z0-9\s-]", "", title.lower().strip())
    base = re.sub(r"-+", "-", re.sub(r"\s+", "-", base))
    return re.sub(r"^-|-$", "", base) or "item"


def redact_calendar_event(event: dict) -> dict:
    """Public view of an event. Private notes never leave the server."""
    keys = ("id", "title", "eventDate", "endDate", "status", "publicSummary", "isPublic")
    public = {k: event[k] for k in keys}
    if not event["isPublic"]:
        public.update(
            title=STATUS_LABELS.get(event["status"], "Scheduled"),
            status="busy" if event["status"] == "available" else event["status"],
            publicSummary="Reserved schedule block",
        )
    return public


def validate_inquiry(name: str, email: str, category: str, description: str, links: str) -> dict:
    errors = {}
    if len(name.strip()) < 2:
        errors["clientName"] = "Please enter your full name (at least 2 characters)."
    if not EMAIL_RE.match(email.strip()):
        errors["clientEmail"] = "Please enter a valid email address."
    if not category.strip():
        errors["serviceCategory"] = "Please choose a service or engagement category."
    if len(description.strip()) < 15:
        errors["projectDescription"] = "Please share at least a brief description (15+ characters)."
    tokens = [t for t in re.split(r"[\s,]+", links) if t]
    if any(not sanitize_external_url(t) for t in tokens):
        errors["referenceLinks"] = "Reference links must use valid http:// or https:// URLs."
    return errors


def is_allowed_upload_filename(filename: str) -> bool:
    lower = filename.lower().strip()
    dot = lower.rfind(".")
    return dot > 0 and lower[dot:] in ALLOWED_UPLOAD_EXTENSIONS
