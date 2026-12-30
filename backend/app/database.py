from datetime import datetime, timezone
import logging
from typing import Generator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class Base(DeclarativeBase):
    """Base declarative class for all SQLAlchemy ORM models."""


engine = create_engine(
    settings.sqlalchemy_database_uri,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
    connect_args={"connect_timeout": 5}
    if settings.sqlalchemy_database_uri.startswith("postgresql")
    else {},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a scoped database session per request and always close it cleanly."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_connection() -> dict:
    """Execute a real connectivity check against the configured PostgreSQL database."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"connected": True, "error": None}
    except SQLAlchemyError as exc:
        logger.warning("Database health check failed: %s", exc.__class__.__name__)
        return {"connected": False, "error": exc.__class__.__name__}
    except Exception as exc:  # pragma: no cover - defensive fallback
        logger.warning("Unexpected database health check error: %s", exc.__class__.__name__)
        return {"connected": False, "error": exc.__class__.__name__}


def init_db() -> bool:
    """Safely create missing tables without deleting or overwriting existing records."""
    # Import models so metadata registers every table before create_all
    from app.models import battery as _battery_models  # noqa: F401
    from app.models import cybersecurity as _cyber_models  # noqa: F401
    from app.models import user as _user_models  # noqa: F401

    try:
        Base.metadata.create_all(bind=engine, checkfirst=True)
        return True
    except SQLAlchemyError as exc:
        logger.error("Could not initialize database schema on startup: %s", exc.__class__.__name__)
        return False


def verify_schema_tables() -> dict:
    """Verify required tables and key columns exist without modifying any data."""
    required_tables = {
        "users": {"id", "full_name", "email", "hashed_password", "created_at", "updated_at"},
        "revoked_tokens": {"id", "jti", "expires_at", "revoked_at"},
    }
    try:
        inspector = inspect(engine)
        existing_tables = set(inspector.get_table_names())
        missing_tables = []
        missing_columns = {}
        for table_name, req_cols in required_tables.items():
            if table_name not in existing_tables:
                missing_tables.append(table_name)
                continue
            present_cols = {col["name"] for col in inspector.get_columns(table_name)}
            diff = sorted(req_cols - present_cols)
            if diff:
                missing_columns[table_name] = diff
        return {
            "ok": not missing_tables and not missing_columns,
            "tables": sorted(existing_tables),
            "missing_tables": missing_tables,
            "missing_columns": missing_columns,
        }
    except SQLAlchemyError as exc:
        return {"ok": False, "error": exc.__class__.__name__}


def cleanup_expired_revoked_tokens(db: Session) -> int:
    """Remove only already-expired entries from revoked_tokens. Never touches users."""
    from app.models.user import RevokedToken

    now = datetime.now(timezone.utc)
    deleted = db.query(RevokedToken).filter(RevokedToken.expires_at < now).delete(synchronize_session=False)
    db.commit()
    return int(deleted)
