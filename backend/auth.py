"""Administrator authentication: passcode, sessions and Google sign-in.

Hashes are compatible with the Node version (scrypt N=16384 r=8 p=1, hex salt used as
text; SHA-256 session tokens), so existing passcodes and sessions keep working.
"""
import hashlib
import hmac
import logging
import secrets
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Request
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy import delete, select

from . import db
from .config import FIREBASE_PROJECT_ID, TRUST_PROXY, env
from .web import ApiError, guard, json_body

SESSION_DURATION = timedelta(hours=8)
RATE_WINDOW_SECONDS = 15 * 60
RATE_MAX_ATTEMPTS = 8
NOT_AUTHORIZED = "This Google account is not authorized for JALFRIS CONTROL."

log = logging.getLogger("jalfris")
router = APIRouter(prefix="/api/admin")
_attempts: dict[str, list[float]] = {}  # client -> [count, reset_at]; per process


def client_key(request: Request) -> str:
    ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("x-forwarded-for")
    if TRUST_PROXY and forwarded:
        # The last entry is the one added by your own proxy; earlier ones can be faked.
        ip = forwarded.split(",")[-1].strip()
    return f"admin-login:{ip}"


def check_rate_limit(key: str) -> None:
    count, reset_at = _attempts.get(key, (0, 0))
    now = time.time()
    if reset_at > now and count >= RATE_MAX_ATTEMPTS:
        wait = int(reset_at - now) + 1
        raise ApiError(429, f"Too many failed attempts. Try again in {wait} seconds.")


def record_failure(key: str) -> None:
    now = time.time()
    entry = _attempts.get(key)
    if not entry or entry[1] <= now:
        _attempts[key] = [1, now + RATE_WINDOW_SECONDS]
    else:
        entry[0] += 1


def hash_secret(secret: str, salt: str | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(secret.encode(), salt=salt.encode(), n=16384, r=8, p=1, dklen=64)
    return digest.hex(), salt


def verify_secret(secret: str, stored_hash: str, salt: str) -> bool:
    return hmac.compare_digest(hash_secret(secret, salt)[0], stored_hash)


def sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def auth_status() -> dict:
    override = bool(env("ADMIN_PIN"))
    row = db.fetch_one(select(db.admin_config).where(db.admin_config.c.id == 1))
    stored = bool(row and row["pinHash"] and row["pinSalt"])
    return {
        "pinConfigured": override or stored,
        "envOverrideActive": override,
        "needsFirstRunClaim": not override and not stored,
        "googleEnabled": True,
    }


def save_pin(pin: str) -> None:
    digest, salt = hash_secret(pin)
    values = {"pinHash": digest, "pinSalt": salt, "updatedAt": db.utcnow()}
    stmt = db.insert(db.admin_config).values(id=1, **values)
    db.write(stmt.on_conflict_do_update(index_elements=["id"], set_=values))


def create_session(method: str, label: str) -> dict:
    token = secrets.token_urlsafe(32)
    expires = db.utcnow() + SESSION_DURATION
    db.write(db.insert(db.admin_sessions).values(
        tokenHash=sha256_hex(token), authMethod=method, label=label, expiresAt=expires))
    return {"token": token, "expiresAt": db.iso(expires), "authMethod": method, "label": label}


def verify_google_token(token: str) -> dict:
    """Check a Firebase ID token's signature, audience, expiry and issuer."""
    claims = google_id_token.verify_firebase_token(
        token, google_requests.Request(), audience=FIREBASE_PROJECT_ID)
    if (not claims or claims.get("iss") != f"https://securetoken.google.com/{FIREBASE_PROJECT_ID}"
            or not claims.get("sub")):
        raise ValueError("Not a valid Firebase ID token")
    return claims


def authorize_google(claims: dict) -> str:
    """Allow OWNER_EMAIL (verified) or an account already listed in admin_users."""
    uid, email = claims["sub"], (claims.get("email") or "").lower()
    owner = env("OWNER_EMAIL").lower()
    users = db.admin_users
    row = db.fetch_one(select(users).where(users.c.uid == uid))
    is_owner = bool(owner) and email == owner and claims.get("email_verified") is True
    if not (is_owner or (row and row["role"] == "admin")):
        raise ApiError(403, NOT_AUTHORIZED)
    if not row:
        stmt = db.insert(users).values(uid=uid, email=email, role="admin")
        db.write(stmt.on_conflict_do_update(
            index_elements=["uid"], set_={"email": email, "role": "admin"}))
    return email or uid


def require_admin(request: Request) -> dict:
    header = request.headers.get("authorization", "")
    if not header.startswith("Bearer "):
        raise ApiError(401, "Authentication required.")
    token = header[len("Bearer "):].strip()
    if not token:
        raise ApiError(401, "Missing authentication token.")
    try:
        sessions = db.admin_sessions
        row = db.fetch_one(select(sessions).where(sessions.c.tokenHash == sha256_hex(token)))
        if row:
            expires = datetime.fromisoformat(row["expiresAt"].rstrip("Z"))
            if expires > db.utcnow():
                return {"authMethod": row["authMethod"], "label": row["label"],
                        "token": token, "expiresAt": row["expiresAt"]}
            db.write(delete(sessions).where(sessions.c.id == row["id"]))
        claims = verify_google_token(token)  # Google sign-in ID token
        label = authorize_google(claims)
        expires = datetime.fromtimestamp(claims["exp"], timezone.utc)
        return {"authMethod": "google", "label": label, "token": token, "expiresAt": db.iso(expires)}
    except ApiError:
        raise
    except Exception:
        log.warning("Admin verification failed", exc_info=True)
        raise ApiError(401, "Invalid or expired administrator session.") from None


@router.get("/auth/status")
def status():
    with guard("Unable to check authentication status."):
        return auth_status()


# First-run passcode setup; locked once claimed or when ADMIN_PIN is set.
@router.post("/auth/claim", status_code=201)
def claim(request: Request, body: dict = Depends(json_body)):
    key = client_key(request)
    check_rate_limit(key)
    with guard("Unable to configure administrator passcode."):
        if not auth_status()["needsFirstRunClaim"]:
            raise ApiError(409, "Administrator passcode is already configured.")
        pin = str(body.get("pin") or "").strip()
        if not 6 <= len(pin) <= 128:
            record_failure(key)
            raise ApiError(400, "Passcode must be at least 6 characters long.")
        save_pin(pin)
        _attempts.pop(key, None)
        return {"session": create_session("pin", "Owner Passcode")}


@router.post("/auth/login")
def login(request: Request, body: dict = Depends(json_body)):
    key = client_key(request)
    check_rate_limit(key)
    with guard("Sign-in failed. Please try again."):
        pin = str(body.get("pin") or "")
        if not pin:
            raise ApiError(400, "Enter your administrator PIN or password.")
        env_pin = env("ADMIN_PIN")
        if env_pin:
            valid, method = hmac.compare_digest(pin.encode(), env_pin.encode()), "env_pin"
        else:
            row = db.fetch_one(select(db.admin_config).where(db.admin_config.c.id == 1))
            if not (row and row["pinHash"] and row["pinSalt"]):
                raise ApiError(409, "No passcode configured yet. Complete first-run setup.")
            valid, method = verify_secret(pin, row["pinHash"], row["pinSalt"]), "pin"
        if not valid:
            record_failure(key)
            raise ApiError(401, "Incorrect administrator passcode.")
        _attempts.pop(key, None)
        return {"session": create_session(method, "Administrator")}


@router.post("/auth/google")
def google_login(body: dict = Depends(json_body)):
    token = str(body.get("idToken") or "").strip()
    if not token:
        raise ApiError(400, "Missing Google sign-in token.")
    try:
        label = authorize_google(verify_google_token(token))
        return {"session": create_session("google", label)}
    except ApiError:
        raise
    except Exception:
        log.warning("Google admin sign-in failed", exc_info=True)
        raise ApiError(401, "Google verification failed. Please try again.") from None


@router.post("/auth/logout")
def logout(session: dict = Depends(require_admin)):
    with guard("Failed to close session."):
        if session["authMethod"] != "google":
            sessions = db.admin_sessions
            db.write(delete(sessions).where(sessions.c.tokenHash == sha256_hex(session["token"])))
        return {"ok": True}


@router.post("/auth/change-pin")
def change_pin(session: dict = Depends(require_admin), body: dict = Depends(json_body)):
    pin = str(body.get("newPin") or "").strip()
    if not 6 <= len(pin) <= 128:
        raise ApiError(400, "New passcode must be at least 6 characters.")
    with guard("Failed to update passcode."):
        save_pin(pin)
        return {"ok": True}


@router.get("/me")
def me(session: dict = Depends(require_admin)):
    return {"authenticated": True, **{k: session[k] for k in ("authMethod", "label", "expiresAt")}}
