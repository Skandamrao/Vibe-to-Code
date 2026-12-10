# ──────────────────────────────────────────────────────────
#  ai_client.py  –  Google Gemini API Wrapper
#  Thin wrapper around the Gemini generative AI API.
# ──────────────────────────────────────────────────────────

import json
import logging
from google import genai

from app.config import settings

logger = logging.getLogger(__name__)

_client = None


def _get_client():
    global _client
    if _client is None:
        _client = genai.Client(api_key=settings.gemini_api_key)
    return _client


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
    Send a request to Google Gemini.
    If json_mode is True, parse the response as JSON.
    If Gemini key is not set, returns a mock/fallback.
    """
    if not settings.gemini_api_key:
        logger.warning("GEMINI_API_KEY not set — returning mock response.")
        return _mock_response(user_prompt)

    try:
        client = _get_client()

        config = {
            "temperature": temperature,
            "max_output_tokens": max_tokens,
        }
        if json_mode:
            config["response_mime_type"] = "application/json"

        response = client.models.generate_content(
            model=model,
            contents=f"{system_prompt}\n\n{user_prompt}",
            config=config,
        )

        content = response.text

        if json_mode:
            try:
                return json.loads(content)
            except json.JSONDecodeError:
                return {"raw": content}

        return content

    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        return _mock_response(user_prompt)


def _mock_response(prompt: str) -> dict:
    """Fallback response when API key is missing or API fails."""
    return {
        "explanation": "Gemini AI is unavailable (GEMINI_API_KEY is missing, invalid, or quota exceeded). Configure a valid GEMINI_API_KEY in backend/.env to enable AI-powered analysis.",
        "fixSuggestion": "# Set a valid key in backend/.env:\n# GEMINI_API_KEY=your-key-here",
        "concept": "API Configuration",
        "_mock": True,
    }
