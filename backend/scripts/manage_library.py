#!/usr/bin/env python3
"""Manage library exercises: add, list, update, delete.

Usage:
  python -m scripts.manage_library list [--search "Bench"]
  python -m scripts.manage_library add "Exercise Name" ["Description"]
  python -m scripts.manage_library update ID "New Name" ["New Description"]
  python -m scripts.manage_library delete ID
"""

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import select

from app.database import async_session_maker
from app.models.library_exercise import LibraryExercise


async def cmd_list(search: str | None = None) -> None:
    async with async_session_maker() as session:
        stmt = select(LibraryExercise).order_by(LibraryExercise.name)
        if search:
            stmt = stmt.where(LibraryExercise.name.ilike(f"%{search}%"))
        result = await session.execute(stmt)
        exercises = list(result.scalars().all())
        if not exercises:
            print("No library exercises found.")
            return
        for e in exercises:
            desc = f" — {e.description}" if e.description else ""
            print(f"  {e.id:4}  {e.name}{desc}")


async def cmd_add(name: str, description: str | None = None) -> None:
    async with async_session_maker() as session:
        existing = await session.execute(
            select(LibraryExercise).where(LibraryExercise.name.ilike(name))
        )
        if existing.scalar_one_or_none():
            print(f"Exercise '{name}' already exists.")
            return
        ex = LibraryExercise(name=name, description=description)
        session.add(ex)
        await session.commit()
        print(f"Added: {ex.name} (id={ex.id})")


async def cmd_update(id: int, name: str, description: str | None = None) -> None:
    async with async_session_maker() as session:
        result = await session.execute(select(LibraryExercise).where(LibraryExercise.id == id))
        ex = result.scalar_one_or_none()
        if not ex:
            print(f"Exercise id={id} not found.")
            return
        ex.name = name
        if description is not None:
            ex.description = description
        await session.commit()
        print(f"Updated: {ex.name} (id={ex.id})")


async def cmd_delete(id: int) -> None:
    async with async_session_maker() as session:
        result = await session.execute(select(LibraryExercise).where(LibraryExercise.id == id))
        ex = result.scalar_one_or_none()
        if not ex:
            print(f"Exercise id={id} not found.")
            return
        name = ex.name
        await session.delete(ex)
        await session.commit()
        print(f"Deleted: {name} (id={id})")


def main() -> None:
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(1)

    cmd = args[0].lower()

    if cmd == "list":
        search = None
        rest = args[1:]
        for i, a in enumerate(rest):
            if a == "--search" and i + 1 < len(rest):
                search = rest[i + 1]
                break
        asyncio.run(cmd_list(search))

    elif cmd == "add":
        if len(args) < 2:
            print("Usage: add \"Exercise Name\" [\"Description\"]")
            sys.exit(1)
        name = args[1]
        desc = args[2] if len(args) > 2 else None
        asyncio.run(cmd_add(name, desc))

    elif cmd == "update":
        if len(args) < 3:
            print("Usage: update ID \"New Name\" [\"New Description\"]")
            sys.exit(1)
        try:
            id = int(args[1])
        except ValueError:
            print("ID must be an integer.")
            sys.exit(1)
        name = args[2]
        desc = args[3] if len(args) > 3 else None
        asyncio.run(cmd_update(id, name, desc))

    elif cmd == "delete":
        if len(args) < 2:
            print("Usage: delete ID")
            sys.exit(1)
        try:
            id = int(args[1])
        except ValueError:
            print("ID must be an integer.")
            sys.exit(1)
        asyncio.run(cmd_delete(id))

    else:
        print(f"Unknown command: {cmd}")
        print(__doc__)
        sys.exit(1)


if __name__ == "__main__":
    main()
