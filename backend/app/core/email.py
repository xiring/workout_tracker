"""Email sending service - uses SMTP (Mailhog in dev)."""

import asyncio
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.core.config import settings


def _send_sync(to: str, subject: str, html_body: str, text_body: str | None = None) -> None:
    """Send email synchronously (runs in thread pool)."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.smtp_from
    msg["To"] = to

    if text_body:
        msg.attach(MIMEText(text_body, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port) as smtp:
        if settings.smtp_user and settings.smtp_password:
            smtp.login(settings.smtp_user, settings.smtp_password)
        smtp.sendmail(settings.smtp_from, to, msg.as_string())


async def send_email(to: str, subject: str, html_body: str, text_body: str | None = None) -> None:
    """Send email asynchronously."""
    await asyncio.to_thread(_send_sync, to, subject, html_body, text_body)


async def send_verification_email(to: str, token: str) -> None:
    """Send email verification link."""
    url = f"{settings.app_url}/verify-email?token={token}"
    subject = "Verify your email - Workout Logger"
    html = f"""
    <p>Thanks for signing up! Click the link below to verify your email:</p>
    <p><a href="{url}">{url}</a></p>
    <p>This link expires in 24 hours.</p>
    <p>If you didn't create an account, you can ignore this email.</p>
    """
    text = f"Verify your email: {url}\n\nThis link expires in 24 hours."
    await send_email(to, subject, html, text)


async def send_password_reset_email(to: str, token: str) -> None:
    """Send password reset link."""
    url = f"{settings.app_url}/reset-password?token={token}"
    subject = "Reset your password - Workout Logger"
    html = f"""
    <p>You requested a password reset. Click the link below to set a new password:</p>
    <p><a href="{url}">{url}</a></p>
    <p>This link expires in 1 hour.</p>
    <p>If you didn't request this, you can ignore this email.</p>
    """
    text = f"Reset your password: {url}\n\nThis link expires in 1 hour."
    await send_email(to, subject, html, text)
