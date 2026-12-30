from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import RevokedToken, User
from app.schemas.user import UserLoginRequest, UserRegisterRequest


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email.strip().lower()).first()


def register_user(db: Session, payload: UserRegisterRequest) -> User:
    """Create a new user account in PostgreSQL with an Argon2id hashed password."""
    normalized_email = str(payload.email).strip().lower()

    try:
        existing_user = get_user_by_email(db, normalized_email)
        if existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            )

        user = User(
            full_name=payload.full_name,
            email=normalized_email,
            hashed_password=hash_password(payload.password),
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user
    except HTTPException:
        raise
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        ) from exc
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc


def login_user(db: Session, payload: UserLoginRequest) -> tuple[str, int, User]:
    """Authenticate credentials against PostgreSQL and return a signed JWT access token."""
    normalized_email = str(payload.email).strip().lower()

    try:
        user = get_user_by_email(db, normalized_email)
    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc

    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token, _jti, expires_in = create_access_token(user_id=user.id, email=user.email)
    return access_token, expires_in, user


def revoke_token(db: Session, token_payload: dict[str, Any]) -> None:
    """Persistently revoke the active JWT token's jti in PostgreSQL."""
    jti = str(token_payload["jti"])
    exp_timestamp = token_payload["exp"]
    expires_at = datetime.fromtimestamp(float(exp_timestamp), tz=timezone.utc)

    try:
        existing = db.query(RevokedToken).filter(RevokedToken.jti == jti).first()
        if existing is None:
            db.add(RevokedToken(jti=jti, expires_at=expires_at))
            db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is currently unavailable.",
        ) from exc
