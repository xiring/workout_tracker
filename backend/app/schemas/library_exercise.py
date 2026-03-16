"""Schemas for library exercises."""

from pydantic import BaseModel


class LibraryExerciseResponse(BaseModel):
    id: int
    name: str
    description: str | None = None

    model_config = {"from_attributes": True}
