# ──────────────────────────────────────────────────────────
#  system.py  –  Runtime AI Status & Safe Key Management
# ──────────────────────────────────────────────────────────

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.config import mask_api_key, set_gemini_api_key, settings
from app.services.live_analyzer import clear_live_cache
from app.utils.ai_client import get_ai_status, reset_ai_client, verify_gemini_key

router = APIRouter()

_LOCAL_HOSTS = {"127.0.0.1", "::1", "localhost", "testclient"}


class AiKeyUpdateRequest(BaseModel):
    api_key: str = Field(default="", max_length=512)
    persist: bool = True
    verify: bool = True


@router.get("/ai-status")
async def read_ai_status():
    """Return non-sensitive Gemini AI configuration and connectivity status."""
    return get_ai_status()


@router.post("/ai-key")
async def update_ai_key(req: AiKeyUpdateRequest, request: Request):
    """
    Hot-swap GEMINI_API_KEY in memory (and optionally persist to backend/.env).
    Restricted to local/loopback requests by default unless ALLOW_REMOTE_KEY_UPDATE=true.
    """
    client_host = request.client.host if request.client else ""
    if not settings.allow_remote_key_update and client_host not in _LOCAL_HOSTS:
        raise HTTPException(
            status_code=403,
            detail="Runtime API key updates are restricted to localhost unless ALLOW_REMOTE_KEY_UPDATE=true.",
        )

    cleaned = req.api_key.strip()
    preview = set_gemini_api_key(cleaned, persist=req.persist)
    reset_ai_client()
    clear_live_cache()

    if not cleaned:
        return {
            "configured": False,
            "status": "fallback",
            "key_preview": "",
            "verified": False,
            "message": "GEMINI_API_KEY cleared — deterministic AST & static analyzers are active.",
        }

    verified = False
    message = "GEMINI_API_KEY saved and active."
    status = "configured"

    if req.verify:
        verified, message = await verify_gemini_key(cleaned)
        status = "connected" if verified else "error"

    return {
        "configured": True,
        "status": status,
        "key_preview": preview or mask_api_key(cleaned),
        "verified": verified,
        "message": message,
    }
