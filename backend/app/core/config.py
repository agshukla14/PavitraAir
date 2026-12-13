import json
from pathlib import Path

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
_ENV_FILE = str(_BACKEND_DIR / ".env")
_DATA_DIR = _BACKEND_DIR / "data"
_DATA_DIR.mkdir(parents=True, exist_ok=True)
_DEFAULT_DB_FILE = _DATA_DIR / "pavitraair.db"
_DEFAULT_DB_URL = f"sqlite:///{_DEFAULT_DB_FILE.as_posix()}"


class Settings(BaseSettings):
    """
    Application Settings loaded from environment variables or .env file.
    """

    PROJECT_NAME: str = "PavitraAir API"
    TAGLINE: str = "Breathe Pure. Live Better."
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_STR: str = "/api"

    # CORS settings
    BACKEND_CORS_ORIGINS: list[str] | str = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    # Database: deterministic absolute path derived from backend root
    DATABASE_URL: str = _DEFAULT_DB_URL

    # Security
    SECRET_KEY: str = "pavitra-air-dev-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30  # Hardened to 30 minutes
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ACCESS_COOKIE_NAME: str = "pavitraair_access"
    REFRESH_COOKIE_NAME: str = "pavitraair_refresh"
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    BODY_SIZE_LIMIT_BYTES: int = 1_048_576  # 1 MB limit
    JWT_ALGORITHM: str = "HS256"

    # AI Provider (Google Gemini)
    # Official models documentation: https://ai.google.dev/gemini-api/docs/models
    # Deprecations reference: https://ai.google.dev/gemini-api/docs/deprecations
    # Retrieval date: November 23, 2026
    # Active, non-deprecated default model with resilient fallback chain.
    GEMINI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-3.6-flash"
    GEMINI_FALLBACK_MODELS: list[str] = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.6-pro"]
    AI_REQUEST_TIMEOUT_SECONDS: float = 15.0
    MAX_RECOMMENDATIONS_COUNT: int = 5

    # Rate Limiting & Cache Backends
    AI_RATE_LIMIT_PER_MINUTE: int = 20
    AUTH_RATE_LIMIT_PER_MINUTE: int = 10
    TELEMETRY_RATE_LIMIT_PER_MINUTE: int = 60
    REDIS_URL: str | None = None

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def resolve_database_url(cls, v: str | None) -> str:
        if not v or v in ("sqlite:///./pavitraair.db", "sqlite:///pavitraair.db"):
            return _DEFAULT_DB_URL
        return v

    @field_validator("GEMINI_FALLBACK_MODELS", mode="before")
    @classmethod
    def validate_fallback_models(cls, v: list[str] | str | None) -> list[str]:
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except Exception:
                pass
            return [m.strip() for m in v.split(",") if m.strip()]
        if isinstance(v, list):
            return v
        return ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.6-pro"]

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        if self.ENVIRONMENT.lower() == "production":
            default_key = "pavitra-air-dev-secret-key-change-in-production"
            if default_key == self.SECRET_KEY or len(self.SECRET_KEY) < 32:
                raise ValueError(
                    "Production security violation: SECRET_KEY must not use the default development key "
                    "and must be at least 32 characters long in production environment."
                )
            if self.DEBUG:
                raise ValueError("Production security violation: DEBUG must be set to False in production environment.")
        return self

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: str | list[str]) -> list[str]:
        if isinstance(v, str):
            if not v.startswith("["):
                return [i.strip() for i in v.split(",") if i.strip()]
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except Exception:
                pass
        elif isinstance(v, list):
            return v
        return ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"]

    model_config = SettingsConfigDict(
        env_file=(_ENV_FILE, ".env", "backend/.env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
