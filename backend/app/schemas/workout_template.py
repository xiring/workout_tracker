"""Pydantic schemas for WorkoutTemplate."""

from pydantic import BaseModel


class TemplateSet(BaseModel):
    """A set in a workout template."""

    exercise_id: int
    exercise_name: str | None = None
    weight: float = 0.0
    reps: int = 0
    duration_seconds: int | None = None
    circuit_group: int | None = None
    circuit_position: int = 0


class WorkoutTemplateCreate(BaseModel):
    name: str
    sets: list[TemplateSet]


class WorkoutTemplateUpdate(BaseModel):
    name: str | None = None
    sets: list[TemplateSet] | None = None


class WorkoutTemplateResponse(BaseModel):
    id: int
    name: str
    sets: list[dict]

    model_config = {"from_attributes": True}
