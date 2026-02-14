# ──────────────────────────────────────────────────────────
#  config.py  –  Centralized Settings
#  Reads from .env via pydantic-settings.
# ──────────────────────────────────────────────────────────

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment / .env file."""

    # Server
    port: int = 5000
    host: str = "0.0.0.0"
    debug: bool = False

    # CORS — comma-separated origins
    cors_origins: str = "http://localhost:3000,http://localhost:5173"

    # Database (add when ready)
    # database_url: str = "sqlite:///./dev.db"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated origins into a list."""
        return [origin.strip() for origin in self.cors_origins.split(",")]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
