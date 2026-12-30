from functools import lru_cache
from typing import List
from urllib.parse import quote_plus

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded securely from environment variables / .env."""

    APP_NAME: str = "EV Intelligence API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    ENABLE_DOCS: bool = True

    # PostgreSQL configuration
    DB_HOST: str = "127.0.0.1"
    DB_PORT: int = 5432
    DB_NAME: str = "ev_intelligence_db"
    DB_USER: str = "postgres"
    DB_PASSWORD: str = ""
    DATABASE_URL: str | None = None

    # JWT configuration (must be overridden with a strong random secret in env)
    JWT_SECRET_KEY: str = "CHANGE_ME_IN_ENV_BEFORE_PRODUCTION_USE"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # CORS configuration (comma-separated string)
    CORS_ORIGINS: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:4173,http://127.0.0.1:4173"
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @property
    def sqlalchemy_database_uri(self) -> str:
        """Build normalized PostgreSQL SQLAlchemy URL (supports Render postgres:// URLs)."""
        if self.DATABASE_URL:
            url = self.DATABASE_URL.strip()
            if url.startswith("postgres://"):
                return "postgresql+psycopg2://" + url[len("postgres://") :]
            if url.startswith("postgresql://"):
                return "postgresql+psycopg2://" + url[len("postgresql://") :]
            return url
        encoded_user = quote_plus(self.DB_USER)
        encoded_password = quote_plus(self.DB_PASSWORD)
        return (
            f"postgresql+psycopg2://{encoded_user}:{encoded_password}"
            f"@{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}"
        )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip().rstrip("/") for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def is_secret_configured(self) -> bool:
        return (
            bool(self.JWT_SECRET_KEY)
            and self.JWT_SECRET_KEY != "CHANGE_ME_IN_ENV_BEFORE_PRODUCTION_USE"
            and self.JWT_SECRET_KEY != "REPLACE_WITH_A_STRONG_RANDOM_SECRET_KEY"
            and len(self.JWT_SECRET_KEY) >= 32
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
