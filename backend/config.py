"""Environment-driven settings. Everything has a safe default for local runs."""
import json
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
# Real environment variables win, then .env.local, then .env.
load_dotenv(ROOT / ".env.local")
load_dotenv(ROOT / ".env")


def env(name: str, default: str = "") -> str:
    return os.environ.get(name, "").strip() or default


DATA_DIR = Path(env("DATA_DIR", str(ROOT / "data"))).resolve()
UPLOADS_DIR = Path(env("UPLOADS_DIR", str(ROOT / "uploads"))).resolve()
DIST_DIR = ROOT / "dist"
PORT = int(env("PORT", "3000"))
TRUST_PROXY = env("TRUST_PROXY") == "1"
FIREBASE_PROJECT_ID = json.loads((ROOT / "firebase-applet-config.json").read_text())["projectId"]
