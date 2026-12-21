"""Small request/response helpers shared by the routers."""
import json
from contextlib import contextmanager
import logging

from fastapi import Request
from pydantic import ValidationError

log = logging.getLogger("jalfris")


class ApiError(Exception):
    def __init__(self, status: int, message: str, **extra):
        self.status = status
        self.body = {"error": message, **extra}


@contextmanager
def guard(message: str):
    """Turn unexpected failures into a 500 with a safe message; details go to the log."""
    try:
        yield
    except ApiError:
        raise
    except Exception:
        log.exception(message)
        raise ApiError(500, message) from None


async def json_body(request: Request) -> dict:
    try:
        data = json.loads(await request.body() or b"{}")
    except (ValueError, RecursionError):
        raise ApiError(400, "Request body must be valid JSON.") from None
    return data if isinstance(data, dict) else {}


def parse(schema, data: dict, message: str):
    try:
        return schema.model_validate(data)
    except ValidationError:
        raise ApiError(400, message) from None


def positive_id(raw: str, message: str = "Invalid ID.") -> int:
    if raw.isascii() and raw.isdigit() and 0 < int(raw) <= 2_147_483_647:
        return int(raw)
    raise ApiError(400, message)
