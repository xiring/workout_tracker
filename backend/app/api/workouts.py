"""Workout API routes."""

import json
from datetime import datetime, UTC, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import PlainTextResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth.deps import CurrentUser
from app.database import get_db
from app.models.exercise import Exercise
from app.models.workout import Workout
from app.models.workout_set import WorkoutSet
from app.schemas.workout import (
    WorkoutCreate,
    WorkoutListItem,
    WorkoutResponse,
    WorkoutSetCreate,
    WorkoutSetResponse,
    WorkoutUpdate,
)

router = APIRouter(prefix="/workouts", tags=["workouts"])


@router.get("/progress/stats")
async def get_progress_stats(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    weeks: int = Query(12, ge=1, le=52),
) -> dict:
    """Get progress stats: personal records, workouts per week, volume by week."""
    # Fetch all workouts with sets and exercises for the user
    cutoff = datetime.now(UTC) - timedelta(weeks=weeks)
    stmt = (
        select(Workout)
        .where(Workout.user_id == current_user.id, Workout.started_at >= cutoff)
        .options(selectinload(Workout.sets).selectinload(WorkoutSet.exercise))
        .order_by(Workout.started_at.desc())
    )
    result = await db.execute(stmt)
    workouts = list(result.scalars().all())

    # Build exercise stats (PRs per exercise) with dates achieved
    exercise_stats: dict[int, dict] = {}
    for w in workouts:
        for ws in w.sets:
            ex_id = ws.exercise_id
            ex_name = ws.exercise.name if ws.exercise else f"Exercise {ex_id}"
            if ex_id not in exercise_stats:
                exercise_stats[ex_id] = {
                    "exercise_id": ex_id,
                    "exercise_name": ex_name,
                    "max_weight": 0.0,
                    "max_reps": 0,
                    "max_volume": 0.0,
                    "estimated_1rm": 0.0,
                    "pr_weight_at": None,
                    "pr_reps_at": None,
                    "pr_volume_at": None,
                    "total_duration_seconds": 0,
                    "workout_count": 0,
                }
            stats = exercise_stats[ex_id]
            w_date = w.started_at.isoformat() if w.started_at else None
            if ws.weight > 0 or ws.reps > 0:
                if ws.weight > stats["max_weight"]:
                    stats["max_weight"] = ws.weight
                    stats["pr_weight_at"] = w_date
                if ws.reps > stats["max_reps"]:
                    stats["max_reps"] = ws.reps
                    stats["pr_reps_at"] = w_date
                vol = ws.weight * ws.reps
                if vol > stats["max_volume"]:
                    stats["max_volume"] = vol
                    stats["pr_volume_at"] = w_date
                # Estimated 1RM (Epley: weight * (1 + reps/30))
                est_1rm = ws.weight * (1 + ws.reps / 30) if ws.reps > 0 else ws.weight
                stats["estimated_1rm"] = max(stats.get("estimated_1rm", 0.0), est_1rm)
            if ws.duration_seconds:
                stats["total_duration_seconds"] += ws.duration_seconds

    # Dedupe workout count per exercise
    for w in workouts:
        seen_ex = set()
        for ws in w.sets:
            if ws.exercise_id not in seen_ex:
                seen_ex.add(ws.exercise_id)
                if ws.exercise_id in exercise_stats:
                    exercise_stats[ws.exercise_id]["workout_count"] += 1

    # Workouts per week
    weekly_workouts: list[dict] = []
    for i in range(weeks):
        week_start = datetime.now(UTC) - timedelta(weeks=weeks - 1 - i)
        week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
        week_end = week_start + timedelta(days=7)
        count = sum(1 for w in workouts if week_start <= w.started_at < week_end)
        weekly_workouts.append({
            "week_start": week_start.isoformat(),
            "count": count,
        })

    # Volume by week
    weekly_volume: list[dict] = []
    for i in range(weeks):
        week_start = datetime.now(UTC) - timedelta(weeks=weeks - 1 - i)
        week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
        week_end = week_start + timedelta(days=7)
        vol = 0.0
        duration = 0
        for w in workouts:
            if week_start <= w.started_at < week_end:
                for ws in w.sets:
                    vol += ws.weight * ws.reps
                    if ws.duration_seconds:
                        duration += ws.duration_seconds
        weekly_volume.append({
            "week_start": week_start.isoformat(),
            "volume": vol,
            "duration_seconds": duration,
        })

    # Streak: consecutive days with at least one workout
    streak = 0
    streak_cutoff = datetime.now(UTC) - timedelta(days=365)
    streak_stmt = (
        select(func.date(Workout.started_at).label("d"))
        .where(Workout.user_id == current_user.id, Workout.started_at >= streak_cutoff)
        .distinct()
        .order_by(func.date(Workout.started_at).desc())
    )
    streak_result = await db.execute(streak_stmt)
    workout_dates = [row[0] for row in streak_result.all()]
    today = datetime.now(UTC).date()
    for i, d in enumerate(workout_dates):
        expected = today - timedelta(days=i)
        if d == expected:
            streak += 1
        else:
            break

    return {
        "exercise_stats": list(exercise_stats.values()),
        "weekly_workouts": weekly_workouts,
        "weekly_volume": weekly_volume,
        "total_workouts": len(workouts),
        "streak_days": streak,
    }


def _set_to_response(ws: WorkoutSet, exercise_name: str | None = None) -> WorkoutSetResponse:
    """Convert WorkoutSet to response schema."""
    return WorkoutSetResponse(
        id=ws.id,
        exercise_id=ws.exercise_id,
        exercise_name=exercise_name,
        weight=ws.weight,
        reps=ws.reps,
        duration_seconds=getattr(ws, "duration_seconds", None),
        set_order=ws.set_order,
        rpe=getattr(ws, "rpe", None),
        rir=getattr(ws, "rir", None),
        notes=getattr(ws, "notes", None),
        circuit_group=getattr(ws, "circuit_group", None),
        circuit_position=getattr(ws, "circuit_position", 0),
    )


@router.get("", response_model=dict)
async def list_workouts(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    search: str | None = Query(None, min_length=1),
) -> dict:
    """List workouts with pagination and search filter."""
    base = (
        select(Workout, func.count(WorkoutSet.id).label("set_count"))
        .outerjoin(WorkoutSet, Workout.id == WorkoutSet.workout_id)
        .where(Workout.user_id == current_user.id)
        .group_by(Workout.id)
        .order_by(Workout.started_at.desc())
    )
    if search:
        base = base.where(Workout.name.ilike(f"%{search}%"))

    # Count total (simple count of workouts with filter)
    count_stmt = select(func.count(Workout.id)).where(Workout.user_id == current_user.id)
    if search:
        count_stmt = count_stmt.where(Workout.name.ilike(f"%{search}%"))
    total = (await db.execute(count_stmt)).scalar() or 0

    result = await db.execute(base.offset(skip).limit(limit))
    rows = result.all()
    items = [
        WorkoutListItem(
            id=w.id,
            name=w.name,
            started_at=w.started_at,
            set_count=set_count or 0,
        )
        for w, set_count in rows
    ]
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/export/data", response_class=PlainTextResponse)
async def export_workout_data(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Export all workouts and exercises as JSON for the current user."""
    # Fetch exercises
    ex_stmt = select(Exercise).where(Exercise.user_id == current_user.id).order_by(Exercise.name)
    ex_result = await db.execute(ex_stmt)
    exercises = list(ex_result.scalars().all())
    exercises_data = [
        {"id": e.id, "name": e.name, "description": e.description}
        for e in exercises
    ]
    # Fetch all workouts with sets
    w_stmt = (
        select(Workout)
        .where(Workout.user_id == current_user.id)
        .options(selectinload(Workout.sets).selectinload(WorkoutSet.exercise))
        .order_by(Workout.started_at.desc())
    )
    w_result = await db.execute(w_stmt)
    workouts = list(w_result.scalars().all())
    workouts_data = []
    for w in workouts:
        sets_data = [
            {
                "exercise_id": ws.exercise_id,
                "exercise_name": ws.exercise.name if ws.exercise else None,
                "weight": ws.weight,
                "reps": ws.reps,
                "duration_seconds": ws.duration_seconds,
            }
            for ws in w.sets
        ]
        workouts_data.append({
            "id": w.id,
            "name": w.name,
            "notes": w.notes,
            "started_at": w.started_at.isoformat(),
            "completed_at": w.completed_at.isoformat() if w.completed_at else None,
            "created_at": w.created_at.isoformat(),
            "sets": sets_data,
        })
    payload = {
        "exported_at": datetime.now(UTC).isoformat(),
        "exercises": exercises_data,
        "workouts": workouts_data,
    }
    return PlainTextResponse(
        json.dumps(payload, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=workout_export.json"},
    )


@router.post("", response_model=WorkoutResponse, status_code=status.HTTP_201_CREATED)
async def create_workout(
    data: WorkoutCreate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Workout:
    """Create a new workout with sets."""
    workout = Workout(
        user_id=current_user.id,
        name=data.name,
        notes=data.notes,
    )
    db.add(workout)
    await db.flush()

    # Verify all exercise IDs belong to the user
    for i, set_data in enumerate(data.sets):
        ex_result = await db.execute(
            select(Exercise).where(
                Exercise.id == set_data.exercise_id,
                Exercise.user_id == current_user.id,
            )
        )
        if not ex_result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Exercise {set_data.exercise_id} not found",
            )
        ws = WorkoutSet(
            workout_id=workout.id,
            exercise_id=set_data.exercise_id,
            weight=set_data.weight,
            reps=set_data.reps,
            duration_seconds=set_data.duration_seconds,
            set_order=i,
            rpe=set_data.rpe,
            rir=set_data.rir,
            notes=set_data.notes,
            circuit_group=set_data.circuit_group,
            circuit_position=set_data.circuit_position,
        )
        db.add(ws)

    workout.completed_at = datetime.now(UTC)
    await db.refresh(workout)
    stmt = select(Workout).where(Workout.id == workout.id).options(
        selectinload(Workout.sets).selectinload(WorkoutSet.exercise)
    )
    r = await db.execute(stmt)
    workout_with_sets = r.scalar_one()
    sets_resp = [
        _set_to_response(ws, ws.exercise.name if ws.exercise else None)
        for ws in workout_with_sets.sets
    ]
    return WorkoutResponse(
        id=workout_with_sets.id,
        name=workout_with_sets.name,
        notes=workout_with_sets.notes,
        started_at=workout_with_sets.started_at,
        completed_at=workout_with_sets.completed_at,
        created_at=workout_with_sets.created_at,
        sets=sets_resp,
    )


@router.get("/{workout_id}", response_model=WorkoutResponse)
async def get_workout(
    workout_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WorkoutResponse:
    """Get a single workout by ID with its sets."""
    stmt = (
        select(Workout)
        .where(Workout.id == workout_id, Workout.user_id == current_user.id)
        .options(selectinload(Workout.sets).selectinload(WorkoutSet.exercise))
    )
    result = await db.execute(stmt)
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found")
    sets_resp = [
        _set_to_response(ws, ws.exercise.name if ws.exercise else None)
        for ws in workout.sets
    ]
    return WorkoutResponse(
        id=workout.id,
        name=workout.name,
        notes=workout.notes,
        started_at=workout.started_at,
        completed_at=workout.completed_at,
        created_at=workout.created_at,
        sets=sets_resp,
    )


@router.patch("/{workout_id}", response_model=WorkoutResponse)
async def update_workout(
    workout_id: int,
    data: WorkoutUpdate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WorkoutResponse:
    """Update a workout (name, notes, or replace sets)."""
    stmt = (
        select(Workout)
        .where(Workout.id == workout_id, Workout.user_id == current_user.id)
        .options(selectinload(Workout.sets).selectinload(WorkoutSet.exercise))
    )
    result = await db.execute(stmt)
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found")
    if data.name is not None:
        workout.name = data.name
    if data.notes is not None:
        workout.notes = data.notes
    if data.sets is not None:
        for ws in list(workout.sets):
            await db.delete(ws)
        for i, set_data in enumerate(data.sets):
            ex_result = await db.execute(
                select(Exercise).where(
                    Exercise.id == set_data.exercise_id,
                    Exercise.user_id == current_user.id,
                )
            )
            if not ex_result.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Exercise {set_data.exercise_id} not found",
                )
            ws = WorkoutSet(
                workout_id=workout.id,
                exercise_id=set_data.exercise_id,
                weight=set_data.weight,
                reps=set_data.reps,
                duration_seconds=set_data.duration_seconds,
                set_order=i,
                rpe=set_data.rpe,
                rir=set_data.rir,
                notes=set_data.notes,
                circuit_group=set_data.circuit_group,
                circuit_position=set_data.circuit_position,
            )
            db.add(ws)
    await db.flush()
    await db.refresh(workout)
    stmt = select(Workout).where(Workout.id == workout.id).options(
        selectinload(Workout.sets).selectinload(WorkoutSet.exercise)
    )
    r = await db.execute(stmt)
    workout_with_sets = r.scalar_one()
    sets_resp = [
        _set_to_response(ws, ws.exercise.name if ws.exercise else None)
        for ws in workout_with_sets.sets
    ]
    return WorkoutResponse(
        id=workout_with_sets.id,
        name=workout_with_sets.name,
        notes=workout_with_sets.notes,
        started_at=workout_with_sets.started_at,
        completed_at=workout_with_sets.completed_at,
        created_at=workout_with_sets.created_at,
        sets=sets_resp,
    )


@router.delete("/{workout_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_workout(
    workout_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete a workout."""
    result = await db.execute(
        select(Workout).where(
            Workout.id == workout_id,
            Workout.user_id == current_user.id,
        )
    )
    workout = result.scalar_one_or_none()
    if not workout:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout not found")
    await db.delete(workout)
