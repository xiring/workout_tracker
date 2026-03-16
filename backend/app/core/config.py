"""Application configuration using Pydantic Settings."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )

    # Database (use postgresql+asyncpg for async SQLAlchemy)
    database_url: str = "postgresql+asyncpg://workout_user:workout_password@localhost:5432/workout_db"

    @property
    def async_database_url(self) -> str:
        """Ensure database URL uses asyncpg driver for async SQLAlchemy."""
        if self.database_url.startswith("postgresql://"):
            return self.database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
        return self.database_url

    # JWT
    secret_key: str = "your-secret-key-change-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # Email (Mailhog: host=localhost, port=1025)
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "Workout Logger <noreply@workoutlogger.app>"
    app_url: str = "http://localhost:3000"

    # Redis (for rate limiting - leave empty for in-memory)
    redis_url: str = ""

    # App
    debug: bool = False


settings = Settings()
