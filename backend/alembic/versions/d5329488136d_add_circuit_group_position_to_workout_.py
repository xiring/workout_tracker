"""add_circuit_group_position_to_workout_sets

Revision ID: d5329488136d
Revises: f69abb43e7e0
Create Date: 2026-03-16 21:12:56.284128

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd5329488136d'
down_revision: Union[str, Sequence[str], None] = 'f69abb43e7e0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("workout_sets", sa.Column("circuit_group", sa.Integer(), nullable=True))
    op.add_column("workout_sets", sa.Column("circuit_position", sa.Integer(), nullable=False, server_default="0"))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("workout_sets", "circuit_position")
    op.drop_column("workout_sets", "circuit_group")
