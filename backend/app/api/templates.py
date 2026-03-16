"""Workout template API routes."""

from datetime import datetime, UTC
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth.deps import CurrentUser
from app.database import get_db
from app.models.exercise import Exercise
from app.models.workout import Workout
from app.models.workout_set import WorkoutSet
from app.models.workout_template import WorkoutTemplate
from app.schemas.workout import WorkoutCreate, WorkoutSetCreate
from app.schemas.workout_template import (
    WorkoutTemplateCreate,
    WorkoutTemplateResponse,
    WorkoutTemplateUpdate,
)

router = APIRouter(prefix="/templates", tags=["templates"])


def _template_to_sets(template: WorkoutTemplate) -> list[dict]:
    return template.sets if template.sets else []


@router.get("", response_model=list[WorkoutTemplateResponse])
async def list_templates(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[WorkoutTemplate]:
    result = await db.execute(
        select(WorkoutTemplate)
        .where(WorkoutTemplate.user_id == current_user.id)
        .order_by(WorkoutTemplate.name)
    )
    return list(result.scalars().all())


@router.post("", response_model=WorkoutTemplateResponse, status_code=status.HTTP_201_CREATED)
async def create_template(
    data: WorkoutTemplateCreate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WorkoutTemplate:
    sets_data = [
        {
            "exercise_id": s.exercise_id,
            "exercise_name": s.exercise_name,
            "weight": s.weight,
            "reps": s.reps,
            "duration_seconds": s.duration_seconds,
            "circuit_group": s.circuit_group,
            "circuit_position": s.circuit_position,
        }
        for s in data.sets
    ]
    for s in data.sets:
        ex = await db.execute(
            select(Exercise).where(
                Exercise.id == s.exercise_id,
                Exercise.user_id == current_user.id,
            )
        )
        if not ex.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Exercise {s.exercise_id} not found",
            )
    template = WorkoutTemplate(
        user_id=current_user.id,
        name=data.name,
        sets=sets_data,
    )
    db.add(template)
    await db.flush()
    await db.refresh(template)
    return template


@router.get("/{template_id}", response_model=WorkoutTemplateResponse)
async def get_template(
    template_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WorkoutTemplate:
    result = await db.execute(
        select(WorkoutTemplate).where(
            WorkoutTemplate.id == template_id,
            WorkoutTemplate.user_id == current_user.id,
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")
    return template


@router.patch("/{template_id}", response_model=WorkoutTemplateResponse)
async def update_template(
    template_id: int,
    data: WorkoutTemplateUpdate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> WorkoutTemplate:
    result = await db.execute(
        select(WorkoutTemplate).where(
            WorkoutTemplate.id == template_id,
            WorkoutTemplate.user_id == current_user.id,
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")
    if data.name is not None:
        template.name = data.name
    if data.sets is not None:
        sets_data = [
            {
                "exercise_id": s.exercise_id,
                "exercise_name": s.exercise_name,
                "weight": s.weight,
                "reps": s.reps,
                "duration_seconds": s.duration_seconds,
                "circuit_group": s.circuit_group,
                "circuit_position": s.circuit_position,
            }
            for s in data.sets
        ]
        for s in data.sets:
            ex = await db.execute(
                select(Exercise).where(
                    Exercise.id == s.exercise_id,
                    Exercise.user_id == current_user.id,
                )
            )
            if not ex.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Exercise {s.exercise_id} not found",
                )
        template.sets = sets_data
    await db.flush()
    await db.refresh(template)
    return template


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(
    template_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    result = await db.execute(
        select(WorkoutTemplate).where(
            WorkoutTemplate.id == template_id,
            WorkoutTemplate.user_id == current_user.id,
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")
    await db.delete(template)


@router.post("/{template_id}/to-workout", status_code=status.HTTP_201_CREATED)
async def create_workout_from_template(
    template_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new workout from a template (sets copied with template defaults)."""
    result = await db.execute(
        select(WorkoutTemplate).where(
            WorkoutTemplate.id == template_id,
            WorkoutTemplate.user_id == current_user.id,
        )
    )
    template = result.scalar_one_or_none()
    if not template:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    sets_data = template.sets or []
    workout_sets = [
        WorkoutSetCreate(
            exercise_id=s["exercise_id"],
            weight=s.get("weight", 0),
            reps=s.get("reps", 0),
            duration_seconds=s.get("duration_seconds"),
            circuit_group=s.get("circuit_group"),
            circuit_position=s.get("circuit_position", 0),
        )
        for s in sets_data
    ]
    for s in workout_sets:
        ex = await db.execute(
            select(Exercise).where(
                Exercise.id == s.exercise_id,
                Exercise.user_id == current_user.id,
            )
        )
        if not ex.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Exercise {s.exercise_id} not found",
            )

    workout = Workout(
        user_id=current_user.id,
        name=template.name,
        notes=None,
    )
    db.add(workout)
    await db.flush()

    for i, s in enumerate(workout_sets):
        ws = WorkoutSet(
            workout_id=workout.id,
            exercise_id=s.exercise_id,
            weight=s.weight,
            reps=s.reps,
            duration_seconds=s.duration_seconds,
            set_order=i,
            circuit_group=s.circuit_group,
            circuit_position=s.circuit_position,
        )
        db.add(ws)

    workout.completed_at = datetime.now(UTC)
    await db.flush()
    await db.refresh(workout)
    return {"id": workout.id, "message": "Workout created"}
