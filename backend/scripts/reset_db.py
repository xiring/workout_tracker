#!/usr/bin/env python3
"""Reset database - drop all tables and recreate them (empty)."""

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Import models so they're registered with Base
from app.models import Exercise, User, Workout, WorkoutSet  # noqa: F401

from app.database import Base, engine, init_db


async def main() -> None:
    """Drop all tables and recreate empty schema."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await init_db()
    print("Database reset complete. All tables dropped and recreated.")


if __name__ == "__main__":
    asyncio.run(main())
