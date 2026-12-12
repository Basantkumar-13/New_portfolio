from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Application settings loaded from backend environment variables."""

    app_name: str = "Portfolio Analytics API"
    app_version: str = "1.0.0"

    github_username: str = "BasantKumar-13"
    github_token: str | None = None
    github_api_base: str = "https://api.github.com"
    github_graphql_url: str = "https://api.github.com/graphql"

    leetcode_username: str = "basant_yadvv"
    leetcode_graphql_url: str = "https://leetcode.com/graphql"

    http_timeout_seconds: float = 12.0
    cache_ttl_seconds: int = 1800  # 30 minutes
    cache_max_entries: int = 128
    refresh_cooldown_seconds: int = 120

    enable_api_docs: bool = False
    allow_username_override: bool = False
    rate_limit_requests_per_minute: int = 60

    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 465
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_use_tls: bool = False
    contact_recipient_email: str = "basantyadav2522@gmail.com"
    contact_rate_limit_per_hour: int = 5

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
