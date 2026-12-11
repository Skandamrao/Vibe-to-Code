# ──────────────────────────────────────────────────────────
#  config.py  –  Centralized Settings
#  Reads from .env via pydantic-settings and supports safe
#  hot-reloading of GEMINI_API_KEY for live demonstrations.
# ──────────────────────────────────────────────────────────

import os
from pathlib import Path
from typing import Optional

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]
ENV_FILE_PATH = BACKEND_DIR / ".env"
_PLACEHOLDER_KEYS = {"", "your-gemini-api-key-here", "changeme", "none", "null"}


def _clean_api_key(raw: Optional[str]) -> str:
    if not raw:
        return ""
    cleaned = raw.strip().strip('"').strip("'")
    if cleaned.lower() in _PLACEHOLDER_KEYS:
        return ""
    return cleaned


def mask_api_key(raw: Optional[str]) -> str:
    key = _clean_api_key(raw)
    if not key:
        return ""
    if len(key) <= 8:
        return "••••"
    return f"{key[:4]}••••{key[-4:]}"


class Settings(BaseSettings):
    """Application settings loaded from environment / .env file."""

    # Server
    port: int = 5000
    host: str = "0.0.0.0"
    debug: bool = False
    serve_frontend: bool = True
    allow_remote_key_update: bool = False

    # CORS — comma-separated origins
    cors_origins: str = (
        "http://localhost:3000,http://localhost:3001,"
        "http://localhost:5173,http://localhost:5000,http://127.0.0.1:5000"
    )

    # Google Gemini
    gemini_api_key: str = ""

    # Sandbox
    sandbox_timeout: int = 5          # seconds
    max_code_length: int = 5000       # characters

    @field_validator("debug", mode="before")
    @classmethod
    def parse_debug_mode(cls, value):
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in {"release", "prod", "production", "false", "0", "off", "no"}:
                return False
            if normalized in {"debug", "dev", "development", "true", "1", "on", "yes"}:
                return True
        return value

    # Database (future)
    # database_url: str = "sqlite:///./dev.db"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated origins into a list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    model_config = SettingsConfigDict(env_file=str(ENV_FILE_PATH), env_file_encoding="utf-8")


settings = Settings()
settings.gemini_api_key = _clean_api_key(settings.gemini_api_key)
_last_env_mtime: Optional[float] = (
    ENV_FILE_PATH.stat().st_mtime if ENV_FILE_PATH.exists() else None
)


def _read_key_from_env_file() -> Optional[str]:
    if not ENV_FILE_PATH.exists():
        return None
    for line in ENV_FILE_PATH.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        k, v = stripped.split("=", 1)
        if k.strip() == "GEMINI_API_KEY":
            return _clean_api_key(v)
    return ""


def get_effective_gemini_key() -> str:
    """Return active Gemini API key, hot-reloading from backend/.env if modified on disk."""
    global _last_env_mtime
    if ENV_FILE_PATH.exists():
        current_mtime = ENV_FILE_PATH.stat().st_mtime
        if _last_env_mtime is None or current_mtime != _last_env_mtime:
            _last_env_mtime = current_mtime
            file_key = _read_key_from_env_file()
            if file_key is not None:
                settings.gemini_api_key = file_key
                os.environ["GEMINI_API_KEY"] = file_key
    return _clean_api_key(settings.gemini_api_key or os.environ.get("GEMINI_API_KEY", ""))


def set_gemini_api_key(new_key: str, *, persist: bool = True) -> str:
    """Update the active Gemini API key in memory and optionally persist to backend/.env."""
    global _last_env_mtime
    cleaned = _clean_api_key(new_key)
    settings.gemini_api_key = cleaned
    os.environ["GEMINI_API_KEY"] = cleaned

    if persist:
        if ENV_FILE_PATH.exists():
            lines = ENV_FILE_PATH.read_text(encoding="utf-8").splitlines()
            updated_lines = []
            replaced = False
            for line in lines:
                stripped = line.strip()
                if stripped and not stripped.startswith("#") and "=" in stripped:
                    k, _ = stripped.split("=", 1)
                    if k.strip() == "GEMINI_API_KEY":
                        updated_lines.append(f"GEMINI_API_KEY={cleaned}")
                        replaced = True
                        continue
                updated_lines.append(line)
            if not replaced:
                updated_lines.append(f"GEMINI_API_KEY={cleaned}")
            ENV_FILE_PATH.write_text("\n".join(updated_lines) + "\n", encoding="utf-8")
        else:
            ENV_FILE_PATH.write_text(f"GEMINI_API_KEY={cleaned}\n", encoding="utf-8")
        _last_env_mtime = ENV_FILE_PATH.stat().st_mtime

    return mask_api_key(cleaned)
