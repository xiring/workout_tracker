"""WorkoutSet model - a single set (weight/reps) linked to an exercise within a workout."""

from typing import TYPE_CHECKING

from sqlalchemy import Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.exercise import Exercise
    from app.models.workout import Workout


class WorkoutSet(Base):
    """
    A single set within a workout - records weight and reps for an exercise.

    One workout contains multiple sets; each set is linked to one exercise.
    """

    __tablename__ = "workout_sets"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    workout_id: Mapped[int] = mapped_column(
        ForeignKey("workouts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    exercise_id: Mapped[int] = mapped_column(
        ForeignKey("exercises.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    weight: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    reps: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    duration_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)
    set_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    rpe: Mapped[float | None] = mapped_column(Float, nullable=True, default=None)  # 1-10
    rir: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)  # reps in reserve
    notes: Mapped[str | None] = mapped_column(String(500), nullable=True, default=None)
    circuit_group: Mapped[int | None] = mapped_column(Integer, nullable=True, default=None)  # same = superset/circuit
    circuit_position: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # A1=0, A2=1, etc.

    # Relationships
    workout: Mapped["Workout"] = relationship("Workout", back_populates="sets")
    exercise: Mapped["Exercise"] = relationship("Exercise", back_populates="workout_sets")
