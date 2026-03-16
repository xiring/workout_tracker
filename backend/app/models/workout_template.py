"""Workout template model - reusable workout structure without logging."""

from typing import Any

from sqlalchemy import ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class WorkoutTemplate(Base):
    """Saved workout structure - exercises and target sets (no actual weights/reps logged)."""

    __tablename__ = "workout_templates"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    # sets: list of {exercise_id, exercise_name?, weight?, reps?, duration_seconds?, circuit_group?, circuit_position?}
    sets: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, nullable=False, default=list)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="workout_templates")
