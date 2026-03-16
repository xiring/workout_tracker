"""Authentication API routes."""

import secrets
import uuid
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Request, status, UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import CurrentUser
from app.auth.schemas import ForgotPassword, ResetPassword, Token, UserCreate, UserLogin, UserResponse, UserUpdate
from app.auth.service import create_access_token, hash_password, verify_password
from app.core.email import send_password_reset_email, send_verification_email
from app.database import get_db
from app.models.user import User

from app.core.rate_limit import RATE_LIMIT_AVAILABLE, limiter

router = APIRouter(prefix="/auth", tags=["auth"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "profiles"
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
MAX_SIZE_BYTES = 5 * 1024 * 1024  # 5MB


def _auth_rate_limit(f):
    if RATE_LIMIT_AVAILABLE and limiter:
        return limiter.limit("5/minute")(f)
    return f


def _resend_rate_limit(f):
    if RATE_LIMIT_AVAILABLE and limiter:
        return limiter.limit("1/minute")(f)
    return f


@router.post("/register", response_model=UserResponse)
@_auth_rate_limit
async def register(
    request: Request,
    data: UserCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    """Register a new user. Sends verification email."""
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )
    token = secrets.token_urlsafe(32)
    user = User(
        email=data.email,
        hashed_password=hash_password(data.password),
        email_verified=False,
        email_verification_token=token,
        email_verification_expires=datetime.now(UTC) + timedelta(hours=24),
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)
    await send_verification_email(user.email, token)
    return user


@router.post("/login", response_model=Token)
@_auth_rate_limit
async def login(
    request: Request,
    data: UserLogin,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Token:
    """Login and return JWT token."""
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    return Token(access_token=create_access_token(user.id))


@router.get("/verify-email")
async def verify_email(
    token: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Verify email with token from verification link."""
    result = await db.execute(
        select(User).where(
            User.email_verification_token == token,
            User.email_verification_expires > datetime.now(UTC),
        )
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification link",
        )
    user.email_verified = True
    user.email_verification_token = None
    user.email_verification_expires = None
    await db.flush()
    return {"message": "Email verified"}


@router.post("/forgot-password")
@_auth_rate_limit
async def forgot_password(
    request: Request,
    data: ForgotPassword,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Send password reset email. Always returns success to prevent email enumeration."""
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    if user:
        token = secrets.token_urlsafe(32)
        user.password_reset_token = token
        user.password_reset_expires = datetime.now(UTC) + timedelta(hours=1)
        await db.flush()
        await send_password_reset_email(user.email, token)
    return {"message": "If that email exists, we sent a reset link"}


@router.post("/reset-password")
@_auth_rate_limit
async def reset_password(
    request: Request,
    data: ResetPassword,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Reset password with token from reset link."""
    result = await db.execute(
        select(User).where(
            User.password_reset_token == data.token,
            User.password_reset_expires > datetime.now(UTC),
        )
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset link",
        )
    user.hashed_password = hash_password(data.new_password)
    user.password_reset_token = None
    user.password_reset_expires = None
    await db.flush()
    return {"message": "Password reset successful"}


@router.post("/resend-verification")
@_resend_rate_limit
async def resend_verification(
    request: Request,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    """Resend verification email."""
    if current_user.email_verified:
        return {"message": "Email already verified"}
    token = secrets.token_urlsafe(32)
    current_user.email_verification_token = token
    current_user.email_verification_expires = datetime.now(UTC) + timedelta(hours=24)
    await db.flush()
    await send_verification_email(current_user.email, token)
    return {"message": "Verification email sent"}


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: CurrentUser) -> User:
    """Get current authenticated user."""
    return current_user


@router.post("/upload-photo", response_model=dict)
async def upload_profile_photo(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    file: Annotated[UploadFile, File()],
) -> dict:
    """Upload a profile photo. Returns the URL to use in profile_photo_url."""
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type. Allowed: JPEG, PNG, GIF, WebP",
        )
    contents = await file.read()
    if len(contents) > MAX_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File too large. Max 5MB.",
        )
    ext = "jpg" if file.content_type == "image/jpeg" else file.filename.split(".")[-1] if file.filename else "png"
    if ext not in ("jpg", "jpeg", "png", "gif", "webp"):
        ext = "jpg"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{current_user.id}_{uuid.uuid4().hex[:12]}.{ext}"
    filepath = UPLOAD_DIR / filename
    filepath.write_bytes(contents)
    url = f"/uploads/profiles/{filename}"
    current_user.profile_photo_url = url
    await db.flush()
    await db.refresh(current_user)
    return {"url": url}


@router.patch("/me", response_model=UserResponse)
async def update_me(
    data: UserUpdate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    """Update current user profile."""
    updates = data.model_dump(exclude_unset=True)
    if "email" in updates and updates["email"] is not None:
        result = await db.execute(select(User).where(User.email == updates["email"], User.id != current_user.id))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )
    for key, value in updates.items():
        if key == "password":
            if value is not None:
                current_user.hashed_password = hash_password(value)
        elif hasattr(current_user, key):
            setattr(current_user, key, value)
    await db.flush()
    await db.refresh(current_user)
    return current_user
