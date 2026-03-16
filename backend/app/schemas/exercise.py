"""Pydantic schemas for Exercise."""

from pydantic import BaseModel


class ExerciseCreate(BaseModel):
    """Schema for creating an exercise."""

    name: str
    description: str | None = None


class ExerciseUpdate(BaseModel):
    """Schema for updating an exercise."""

    name: str | None = None
    description: str | None = None


class ExerciseResponse(BaseModel):
    """Schema for exercise in API responses."""

    id: int
    name: str
    description: str | None = None

    model_config = {"from_attributes": True}


class ExerciseListResponse(BaseModel):
    """Paginated list of exercises."""

    items: list[ExerciseResponse]
    total: int
    skip: int
    limit: int
