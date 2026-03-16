"""FastAPI application entry point."""

import time
from pathlib import Path

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.auth import router as auth_router
from app.api.exercises import router as exercises_router
from app.api.measurements import router as measurements_router
from app.api.templates import router as templates_router
from app.api.workouts import router as workouts_router
from app.core.rate_limit import RATE_LIMIT_AVAILABLE, limiter
from app.core.logging import get_logger, setup_logging
from app.database import init_db

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads" / "profiles"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan - startup and shutdown events."""
    setup_logging()
    await init_db()
    yield


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log API requests with method, path, status, and duration."""

    async def dispatch(self, request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - start) * 1000
        logger = get_logger("api")
        logger.info(
            "%s %s %d %.2fms",
            request.method,
            request.url.path,
            response.status_code,
            duration_ms,
        )
        return response


app = FastAPI(
    title="Workout Logger API",
    description="MVP API for logging workouts, exercises, and sets",
    version="0.1.0",
    lifespan=lifespan,
)

if RATE_LIMIT_AVAILABLE and limiter:
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    app.add_middleware(SlowAPIMiddleware)

app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(exercises_router)
app.include_router(measurements_router)
app.include_router(templates_router)
app.include_router(workouts_router)

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR.parent)), name="uploads")


@app.get("/health")
async def health_check() -> dict:
    """Health check endpoint for Docker and load balancers."""
    from sqlalchemy import text

    from app.database import async_session_maker

    status = "ok"
    db_ok = True
    try:
        async with async_session_maker() as session:
            await session.execute(text("SELECT 1"))
    except Exception:
        db_ok = False
        status = "degraded"

    return {
        "status": status,
        "database": "ok" if db_ok else "error",
    }
