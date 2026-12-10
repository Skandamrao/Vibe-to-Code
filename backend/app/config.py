# ──────────────────────────────────────────────────────────
#  config.py  –  Centralized Settings
#  Reads from .env via pydantic-settings.
# ──────────────────────────────────────────────────────────

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment / .env file."""

    # Server
    port: int = 5000
    host: str = "0.0.0.0"
    debug: bool = False

    # CORS — comma-separated origins
    cors_origins: str = "http://localhost:3000,http://localhost:3001,http://localhost:5173"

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
        return [origin.strip() for origin in self.cors_origins.split(",")]

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


settings = Settings()
