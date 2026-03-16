#!/usr/bin/env python3
"""Database seeder - creates sample users, exercises, and workouts."""

import asyncio
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

# Add backend to path so we can import app
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import select

from app.auth.service import hash_password
from app.database import async_session_maker, engine
from app.models.exercise import Exercise
from app.models.library_exercise import LibraryExercise
from app.models.user import User
from app.models.workout import Workout
from app.models.workout_set import WorkoutSet

LIBRARY_EXERCISES = [
    ("Bench Press", "Barbell bench press - flat"),
    ("Squat", "Barbell back squat"),
    ("Deadlift", "Conventional deadlift"),
    ("Overhead Press", "Standing barbell OHP"),
    ("Barbell Row", "Bent-over barbell row"),
    ("Pull-ups", "Weighted or bodyweight pull-ups"),
    ("Lunges", "Walking or stationary lunges"),
    ("Romanian Deadlift", "RDL - hamstring focus"),
    ("Incline Bench Press", "Incline barbell bench"),
    ("Lat Pulldown", "Cable lat pulldown"),
    ("Leg Press", "Leg press machine"),
    ("Cable Row", "Seated cable row"),
    ("Dumbbell Fly", "Chest fly"),
    ("Bicep Curl", "Barbell or dumbbell curl"),
    ("Tricep Pushdown", "Cable tricep pushdown"),
    ("Leg Curl", "Lying or seated leg curl"),
    ("Leg Extension", "Leg extension machine"),
    ("Calf Raise", "Standing or seated calf raise"),
    ("Face Pull", "Cable face pull"),
    ("Lateral Raise", "Dumbbell lateral raise"),
    ("Front Raise", "Dumbbell front raise"),
    ("Shrugs", "Barbell or dumbbell shrugs"),
    ("Plank", "Core plank hold"),
    ("Crunch", "Ab crunch"),
    ("Hip Thrust", "Barbell hip thrust"),
    ("Goblet Squat", "Dumbbell goblet squat"),
    ("Push-ups", "Bodyweight push-ups"),
    ("Dips", "Bench or parallel bar dips"),
    ("Chin-ups", "Underhand grip pull-ups"),
    ("Kettlebell Swing", "Two-handed kettlebell swing"),
]

# Seed data
SEED_PASSWORD = "password123"

USERS = [
    {"email": "alice@example.com", "password": SEED_PASSWORD},
    {"email": "bob@example.com", "password": SEED_PASSWORD},
]

EXERCISES_BY_USER = [
    # Alice's exercises
    [
        {"name": "Bench Press", "description": "Barbell bench press"},
        {"name": "Squat", "description": "Barbell back squat"},
        {"name": "Deadlift", "description": "Conventional deadlift"},
        {"name": "Overhead Press", "description": "Standing barbell OHP"},
        {"name": "Barbell Row", "description": "Bent-over barbell row"},
    ],
    # Bob's exercises
    [
        {"name": "Bench Press", "description": None},
        {"name": "Squat", "description": None},
        {"name": "Pull-ups", "description": "Weighted pull-ups"},
        {"name": "Lunges", "description": "Walking lunges"},
    ],
]

# Workouts: list of (name, notes, [(exercise_index, weight_kg, reps), ...])
WORKOUTS_BY_USER = [
    # Alice's workouts
    [
        ("Push Day", "Felt strong", [(0, 61, 10), (0, 70, 8), (0, 79, 5), (3, 43, 8), (3, 43, 8)]),
        ("Leg Day", "Squats were tough", [(1, 61, 10), (1, 84, 8), (1, 102, 5), (1, 102, 5)]),
        ("Pull Day", None, [(4, 61, 10), (4, 70, 8), (4, 70, 8)]),
        ("Full Body", "Quick session", [(0, 61, 8), (1, 84, 6), (2, 102, 5)]),
        ("Push Day", "PR on bench!", [(0, 61, 10), (0, 70, 8), (0, 84, 5), (3, 43, 10)]),
    ],
    # Bob's workouts
    [
        ("Upper Body", None, [(0, 43, 10), (0, 52, 8), (2, 0, 8), (2, 5, 6)]),
        ("Leg Day", "First squat session", [(1, 43, 10), (1, 61, 8), (3, 0, 12)]),
        ("Chest & Back", None, [(0, 43, 12), (0, 52, 8), (2, 0, 10)]),
    ],
]


async def reset_db() -> None:
    """Drop all tables and recreate them."""
    from app.database import Base

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    print("Database reset complete.")


async def seed() -> None:
    """Seed the database with sample data."""
    # Ensure tables exist (init_db is idempotent - creates only if missing)
    from app.database import init_db
    await init_db()

    async with async_session_maker() as session:
        # Seed library exercises if empty
        lib_result = await session.execute(select(LibraryExercise).limit(1))
        if not lib_result.scalar_one_or_none():
            for name, desc in LIBRARY_EXERCISES:
                session.add(LibraryExercise(name=name, description=desc))
            await session.flush()
            print(f"Seeded {len(LIBRARY_EXERCISES)} library exercises.")

        # Check if already seeded
        result = await session.execute(select(User).limit(1))
        if result.scalar_one_or_none():
            print("Database already has data. Use --reset to drop and reseed.")
            return

        # Create users
        users: list[User] = []
        for u in USERS:
            user = User(
                email=u["email"],
                hashed_password=hash_password(u["password"]),
            )
            session.add(user)
            await session.flush()
            users.append(user)

        print(f"Created {len(users)} users.")

        # Create exercises per user
        all_exercises: dict[int, list[Exercise]] = {}
        for i, user in enumerate(users):
            ex_list = []
            for ex_data in EXERCISES_BY_USER[i]:
                ex = Exercise(
                    user_id=user.id,
                    name=ex_data["name"],
                    description=ex_data.get("description"),
                )
                session.add(ex)
                await session.flush()
                ex_list.append(ex)
            all_exercises[user.id] = ex_list
            print(f"  User {user.email}: {len(ex_list)} exercises")

        # Create workouts with sets (backdated - most recent first)
        day_offset = 0
        for i, user in enumerate(users):
            exercises = all_exercises[user.id]
            for j, w_data in enumerate(WORKOUTS_BY_USER[i]):
                name, notes, sets_data = w_data
                dt = datetime.now(UTC) - timedelta(days=day_offset)
                day_offset += 1
                workout = Workout(
                    user_id=user.id,
                    name=name,
                    notes=notes,
                    started_at=dt,
                    completed_at=dt,
                )
                session.add(workout)
                await session.flush()

                for order, (ex_idx, weight, reps) in enumerate(sets_data):
                    ex = exercises[ex_idx]
                    ws = WorkoutSet(
                        workout_id=workout.id,
                        exercise_id=ex.id,
                        weight=float(weight),
                        reps=reps,
                        set_order=order,
                    )
                    session.add(ws)

            print(f"  User {user.email}: {len(WORKOUTS_BY_USER[i])} workouts")

        await session.commit()
        print("Seed complete.")
        print("\nLogin credentials:")
        for u in USERS:
            print(f"  {u['email']} / {SEED_PASSWORD}")


async def main() -> None:
    """Run seeder with optional --reset flag."""
    reset = "--reset" in sys.argv or "-r" in sys.argv
    if reset:
        await reset_db()
    await seed()


if __name__ == "__main__":
    asyncio.run(main())
