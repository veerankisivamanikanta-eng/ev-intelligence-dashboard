from typing import Any

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import get_current_token_payload, get_current_user
from app.database import get_db
from app.models.user import User
from app.schemas.user import (
    AuthTokenResponse,
    LogoutResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserRegisterResponse,
    UserResponse,
)
from app.services.auth_service import login_user, register_user, revoke_token

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserRegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new EV Intelligence user account",
)
def register(
    payload: UserRegisterRequest,
    db: Session = Depends(get_db),
) -> UserRegisterResponse:
    """Validate input, hash password with Argon2id, and persist the user in PostgreSQL."""
    user = register_user(db, payload)
    return UserRegisterResponse(
        message="Account created successfully.",
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_200_OK,
    summary="Authenticate user and issue JWT access token",
)
def login(
    payload: UserLoginRequest,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Verify email/password credentials and return a signed JWT plus public user profile."""
    access_token, expires_in, user = login_user(db, payload)
    return AuthTokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=expires_in,
        user=UserResponse.model_validate(user),
    )


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Get authenticated user profile",
)
def get_me(
    current_user: User = Depends(get_current_user),
) -> UserResponse:
    """Verify Bearer JWT (including revocation check) and return the user's profile."""
    return UserResponse.model_validate(current_user)


@router.post(
    "/logout",
    response_model=LogoutResponse,
    status_code=status.HTTP_200_OK,
    summary="Invalidate the current JWT access token",
)
def logout(
    token_payload: dict[str, Any] = Depends(get_current_token_payload),
    db: Session = Depends(get_db),
) -> LogoutResponse:
    """Record the token's jti in PostgreSQL `revoked_tokens` so it cannot be reused."""
    revoke_token(db, token_payload)
    return LogoutResponse(message="Logged out successfully. Access token invalidated.")
