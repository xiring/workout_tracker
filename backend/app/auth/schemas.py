"""Pydantic schemas for authentication."""

from datetime import date

from pydantic import BaseModel, EmailStr


class UserCreate(BaseModel):
    """Schema for user registration."""

    email: EmailStr
    password: str


class UserLogin(BaseModel):
    """Schema for user login."""

    email: EmailStr
    password: str


class Token(BaseModel):
    """JWT token response."""

    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    """User data in API responses."""

    id: int
    email: str
    name: str | None = None
    profile_photo_url: str | None = None
    weight_kg: float | None = None
    height_cm: float | None = None
    date_of_birth: date | None = None
    email_verified: bool = False

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    """Schema for updating user profile."""

    email: EmailStr | None = None
    password: str | None = None
    name: str | None = None
    profile_photo_url: str | None = None
    weight_kg: float | None = None
    height_cm: float | None = None
    date_of_birth: date | None = None


class ForgotPassword(BaseModel):
    email: EmailStr


class ResetPassword(BaseModel):
    token: str
    new_password: str
