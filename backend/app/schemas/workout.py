"""Pydantic schemas for Workout and WorkoutSet."""

from datetime import datetime

from pydantic import BaseModel


class WorkoutSetCreate(BaseModel):
    """Schema for creating a workout set."""

    exercise_id: int
    weight: float = 0.0
    reps: int = 0
    duration_seconds: int | None = None
    rpe: float | None = None
    rir: int | None = None
    notes: str | None = None
    circuit_group: int | None = None
    circuit_position: int = 0


class WorkoutSetResponse(BaseModel):
    """Schema for workout set in API responses."""

    id: int
    exercise_id: int
    exercise_name: str | None = None
    weight: float
    reps: int
    duration_seconds: int | None = None
    set_order: int
    rpe: float | None = None
    rir: int | None = None
    notes: str | None = None
    circuit_group: int | None = None
    circuit_position: int = 0

    model_config = {"from_attributes": True}


class WorkoutCreate(BaseModel):
    """Schema for creating a workout."""

    name: str | None = None
    notes: str | None = None
    sets: list[WorkoutSetCreate]


class WorkoutUpdate(BaseModel):
    """Schema for updating a workout."""

    name: str | None = None
    notes: str | None = None
    sets: list[WorkoutSetCreate] | None = None


class WorkoutResponse(BaseModel):
    """Schema for workout in API responses."""

    id: int
    name: str | None
    notes: str | None
    started_at: datetime
    completed_at: datetime | None
    created_at: datetime
    sets: list[WorkoutSetResponse] = []

    model_config = {"from_attributes": True}


class WorkoutListItem(BaseModel):
    """Schema for workout in list views."""

    id: int
    name: str | None
    started_at: datetime
    set_count: int = 0

    model_config = {"from_attributes": True}
