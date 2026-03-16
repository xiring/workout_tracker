"""Shared rate limiter for API routes. Uses Redis when REDIS_URL is set."""

try:
    from slowapi import Limiter
    from slowapi.util import get_remote_address

    from app.core.config import settings

    storage_uri = settings.redis_url.strip() or None
    limiter = Limiter(
        key_func=get_remote_address,
        default_limits=["200/minute"],
        storage_uri=storage_uri,
    )
    RATE_LIMIT_AVAILABLE = True
except ImportError:
    limiter = None
    RATE_LIMIT_AVAILABLE = False
