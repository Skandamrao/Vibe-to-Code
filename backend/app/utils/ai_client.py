# ──────────────────────────────────────────────────────────
#  ai_client.py  –  Google Gemini API Wrapper
#  Non-blocking async wrapper around google.genai with safe
#  hot-reloading when GEMINI_API_KEY is updated.
# ──────────────────────────────────────────────────────────

import asyncio
import json
import logging
from typing import Optional
from google import genai

from app.config import get_effective_gemini_key, mask_api_key

logger = logging.getLogger(__name__)

_client = None
_client_key: str = ""
_last_ai_verified: Optional[bool] = None
_last_ai_error: Optional[str] = None


def reset_ai_client():
    """Reset cached Gemini SDK client and verification state."""
    global _client, _client_key, _last_ai_verified, _last_ai_error
    _client = None
    _client_key = ""
    _last_ai_verified = None
    _last_ai_error = None


def get_gemini_client():
    """Return a genai.Client matching the active GEMINI_API_KEY (or None if unset)."""
    global _client, _client_key, _last_ai_verified, _last_ai_error
    active_key = get_effective_gemini_key()
    if not active_key:
        _client = None
        _client_key = ""
        return None
    if _client is None or _client_key != active_key:
        _client = genai.Client(api_key=active_key)
        _client_key = active_key
        _last_ai_verified = None
        _last_ai_error = None
    return _client


def _sanitize_error(exc: Exception) -> str:
    msg = str(exc)
    if "API_KEY_INVALID" in msg or "API key not valid" in msg:
        return "API key rejected by Google Gemini (API_KEY_INVALID)."
    if "429" in msg or "RESOURCE_EXHAUSTED" in msg:
        return "Gemini API quota exceeded (429 RESOURCE_EXHAUSTED)."
    return msg.splitlines()[0][:180]


def get_ai_status() -> dict:
    """Return non-sensitive AI configuration & connection status."""
    active_key = get_effective_gemini_key()
    if not active_key:
        return {
            "configured": False,
            "status": "fallback",
            "key_preview": "",
            "verified": False,
            "message": "No GEMINI_API_KEY configured — deterministic AST & static analyzers are active.",
        }
    if _last_ai_verified is True:
        status = "connected"
        message = "Live Gemini AI is configured and verified."
    elif _last_ai_verified is False:
        status = "error"
        message = _last_ai_error or "Gemini AI call failed; deterministic fallbacks are active."
    else:
        status = "configured"
        message = "GEMINI_API_KEY is configured and ready (not yet pinged in this session)."

    return {
        "configured": True,
        "status": status,
        "key_preview": mask_api_key(active_key),
        "verified": _last_ai_verified is True,
        "message": message,
    }


async def verify_gemini_key(api_key: Optional[str] = None) -> tuple[bool, str]:
    """Perform a lightweight live verification call against Gemini."""
    global _last_ai_verified, _last_ai_error
    key = api_key.strip() if api_key is not None else get_effective_gemini_key()
    if not key:
        _last_ai_verified = False
        _last_ai_error = "No API key provided."
        return False, _last_ai_error

    try:
        client = genai.Client(api_key=key)
        await asyncio.to_thread(
            lambda: client.models.generate_content(
                model="gemini-2.0-flash",
                contents="Reply with OK.",
                config={"max_output_tokens": 8, "temperature": 0.0},
            )
        )
        _last_ai_verified = True
        _last_ai_error = None
        return True, "Live Gemini API key verified successfully."
    except Exception as exc:
        _last_ai_verified = False
        _last_ai_error = _sanitize_error(exc)
        logger.warning("Gemini key verification failed: %s", _last_ai_error)
        return False, _last_ai_error


async def chat(
    system_prompt: str,
    user_prompt: str,
    *,
    model: str = "gemini-2.0-flash",
    temperature: float = 0.3,
    max_tokens: int = 1024,
    json_mode: bool = True,
) -> dict | str:
    """
    Send a request to Google Gemini without blocking the FastAPI event loop.
    If json_mode is True, parse the response as JSON.
    If Gemini key is missing or fails, returns a deterministic fallback payload.
    """
    global _last_ai_verified, _last_ai_error
    client = get_gemini_client()
    if client is None:
        logger.warning("GEMINI_API_KEY not set — returning fallback response.")
        return _mock_response(user_prompt)

    try:
        config = {
            "temperature": temperature,
            "max_output_tokens": max_tokens,
        }
        if json_mode:
            config["response_mime_type"] = "application/json"

        response = await asyncio.to_thread(
            client.models.generate_content,
            model=model,
            contents=f"{system_prompt}\n\n{user_prompt}",
            config=config,
        )

        _last_ai_verified = True
        _last_ai_error = None
        content = response.text or ""

        if json_mode:
            try:
                return json.loads(content)
            except json.JSONDecodeError:
                return {"raw": content}

        return content

    except Exception as exc:
        _last_ai_verified = False
        _last_ai_error = _sanitize_error(exc)
        logger.error("Gemini API error: %s", _last_ai_error)
        return _mock_response(user_prompt)


def _mock_response(prompt: str) -> dict:
    """Fallback response when API key is missing or API fails."""
    return {
        "explanation": "Gemini AI is unavailable (GEMINI_API_KEY is missing, invalid, or quota exceeded). Configure a valid GEMINI_API_KEY in Settings or backend/.env to enable AI-powered analysis.",
        "fixSuggestion": "# Paste your GEMINI_API_KEY in Settings (top-right gear icon) or backend/.env:\n# GEMINI_API_KEY=your-key-here",
        "concept": "API Configuration",
        "_mock": True,
    }
