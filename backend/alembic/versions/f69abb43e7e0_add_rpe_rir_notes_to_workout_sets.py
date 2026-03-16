"""add_rpe_rir_notes_to_workout_sets

Revision ID: f69abb43e7e0
Revises: 
Create Date: 2026-03-16 21:07:49.480558

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f69abb43e7e0'
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("workout_sets", sa.Column("rpe", sa.Float(), nullable=True))
    op.add_column("workout_sets", sa.Column("rir", sa.Integer(), nullable=True))
    op.add_column("workout_sets", sa.Column("notes", sa.String(500), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("workout_sets", "notes")
    op.drop_column("workout_sets", "rir")
    op.drop_column("workout_sets", "rpe")
