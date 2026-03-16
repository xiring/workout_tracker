"""Exercise API routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.deps import CurrentUser
from app.database import get_db
from app.models.exercise import Exercise
from app.models.library_exercise import LibraryExercise
from app.schemas.exercise import ExerciseCreate, ExerciseListResponse, ExerciseResponse, ExerciseUpdate
from app.schemas.library_exercise import LibraryExerciseResponse

router = APIRouter(prefix="/exercises", tags=["exercises"])


@router.get("", response_model=ExerciseListResponse)
async def list_exercises(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=500),
    search: str | None = Query(None, min_length=1),
) -> ExerciseListResponse:
    """List exercises with pagination and search filter."""
    base = select(Exercise).where(Exercise.user_id == current_user.id)
    if search:
        base = base.where(Exercise.name.ilike(f"%{search}%"))
    base = base.order_by(Exercise.name)

    # Count total
    count_stmt = select(func.count()).select_from(base.subquery())
    total = (await db.execute(count_stmt)).scalar() or 0

    # Paginated results
    result = await db.execute(base.offset(skip).limit(limit))
    exercises = list(result.scalars().all())
    items = [ExerciseResponse.model_validate(e) for e in exercises]

    return ExerciseListResponse(items=items, total=total, skip=skip, limit=limit)


@router.post("", response_model=ExerciseResponse, status_code=status.HTTP_201_CREATED)
async def create_exercise(
    data: ExerciseCreate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Exercise:
    """Create a new exercise."""
    exercise = Exercise(
        user_id=current_user.id,
        name=data.name,
        description=data.description,
    )
    db.add(exercise)
    await db.flush()
    await db.refresh(exercise)
    return exercise


@router.get("/library", response_model=list[LibraryExerciseResponse])
async def list_library_exercises(
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
    search: str | None = Query(None, min_length=1),
) -> list[LibraryExerciseResponse]:
    """List shared library exercises. Excludes ones the user already has."""
    base = select(LibraryExercise)
    if search:
        base = base.where(LibraryExercise.name.ilike(f"%{search}%"))
    base = base.order_by(LibraryExercise.name)
    result = await db.execute(base)
    library = list(result.scalars().all())

    user_exercise_names = {
        r[0].lower()
        for r in (await db.execute(select(Exercise.name).where(Exercise.user_id == current_user.id))).all()
    }
    items = [
        LibraryExerciseResponse.model_validate(le)
        for le in library
        if le.name.lower() not in user_exercise_names
    ]
    return items


@router.post("/from-library/{library_exercise_id}", response_model=ExerciseResponse, status_code=status.HTTP_201_CREATED)
async def add_from_library(
    library_exercise_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Exercise:
    """Add a library exercise to the user's personal catalog."""
    result = await db.execute(
        select(LibraryExercise).where(LibraryExercise.id == library_exercise_id)
    )
    lib_ex = result.scalar_one_or_none()
    if not lib_ex:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Library exercise not found")

    existing = await db.execute(
        select(Exercise).where(
            Exercise.user_id == current_user.id,
            func.lower(Exercise.name) == lib_ex.name.lower(),
        )
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have this exercise",
        )

    exercise = Exercise(
        user_id=current_user.id,
        name=lib_ex.name,
        description=lib_ex.description,
    )
    db.add(exercise)
    await db.flush()
    await db.refresh(exercise)
    return exercise


@router.get("/{exercise_id}", response_model=ExerciseResponse)
async def get_exercise(
    exercise_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Exercise:
    """Get a single exercise by ID."""
    result = await db.execute(
        select(Exercise).where(
            Exercise.id == exercise_id,
            Exercise.user_id == current_user.id,
        )
    )
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found")
    return exercise


@router.patch("/{exercise_id}", response_model=ExerciseResponse)
async def update_exercise(
    exercise_id: int,
    data: ExerciseUpdate,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Exercise:
    """Update an exercise."""
    result = await db.execute(
        select(Exercise).where(
            Exercise.id == exercise_id,
            Exercise.user_id == current_user.id,
        )
    )
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found")
    if data.name is not None:
        exercise.name = data.name
    if data.description is not None:
        exercise.description = data.description
    await db.flush()
    await db.refresh(exercise)
    return exercise


@router.delete("/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exercise(
    exercise_id: int,
    current_user: CurrentUser,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    """Delete an exercise."""
    result = await db.execute(
        select(Exercise).where(
            Exercise.id == exercise_id,
            Exercise.user_id == current_user.id,
        )
    )
    exercise = result.scalar_one_or_none()
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found")
    await db.delete(exercise)
