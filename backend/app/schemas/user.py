from datetime import datetime

from pydantic import AliasChoices, BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserRegisterRequest(BaseModel):
    """Registration payload accepting `full_name` (or frontend camelCase `fullName`)."""

    full_name: str = Field(
        ...,
        min_length=2,
        max_length=120,
        validation_alias=AliasChoices("full_name", "fullName"),
        description="User's full name",
    )
    email: EmailStr = Field(..., max_length=255, description="Unique user email address")
    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description="Password (minimum 8 characters)",
    )

    model_config = ConfigDict(populate_by_name=True)

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        cleaned = " ".join(value.strip().split())
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters long.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserLoginRequest(BaseModel):
    """Login credentials payload."""

    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserResponse(BaseModel):
    """Public user profile returned by APIs. Never includes passwords or hashes."""

    id: int
    full_name: str
    email: EmailStr
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserRegisterResponse(BaseModel):
    """Response returned after successful registration."""

    message: str
    user: UserResponse


class AuthTokenResponse(BaseModel):
    """JWT access token and public user profile returned after successful login."""

    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class LogoutResponse(BaseModel):
    """Confirmation returned after invalidating the active JWT token."""

    message: str
