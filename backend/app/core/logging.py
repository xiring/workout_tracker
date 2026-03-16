"""Structured logging configuration for the API."""

import logging
import sys
from typing import Any

from app.core.config import settings


def get_logger(name: str) -> logging.Logger:
    """Get a configured logger instance."""
    return logging.getLogger(name)


def setup_logging() -> None:
    """Configure structured logging for the application."""
    level = logging.DEBUG if settings.debug else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
        stream=sys.stdout,
    )


def log_request(
    logger: logging.Logger,
    method: str,
    path: str,
    status_code: int,
    duration_ms: float,
    **extra: Any,
) -> None:
    """Log an API request with structured fields."""
    level = logging.WARNING if status_code >= 400 else logging.INFO
    logger.log(
        level,
        "%s %s %d %.2fms",
        method,
        path,
        status_code,
        duration_ms,
        extra={"method": method, "path": path, "status_code": status_code, "duration_ms": duration_ms, **extra},
    )


def log_error(logger: logging.Logger, message: str, exc: Exception | None = None, **extra: Any) -> None:
    """Log an error with optional exception."""
    logger.error(
        "%s%s",
        message,
        f" | {exc!r}" if exc else "",
        exc_info=exc is not None,
        extra=extra,
    )
