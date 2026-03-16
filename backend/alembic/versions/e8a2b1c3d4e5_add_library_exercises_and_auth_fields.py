"""add_library_exercises_and_auth_fields

Revision ID: e8a2b1c3d4e5
Revises: c1376ca52072
Create Date: 2026-03-16

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e8a2b1c3d4e5"
down_revision: Union[str, Sequence[str], None] = "c1376ca52072"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "library_exercises",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("description", sa.String(500), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_library_exercises_name", "library_exercises", ["name"])

    op.add_column("users", sa.Column("email_verified", sa.Boolean(), nullable=False, server_default="true"))
    op.add_column("users", sa.Column("email_verification_token", sa.String(64), nullable=True))
    op.add_column("users", sa.Column("email_verification_expires", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("password_reset_token", sa.String(64), nullable=True))
    op.add_column("users", sa.Column("password_reset_expires", sa.DateTime(timezone=True), nullable=True))
    op.create_index("ix_users_email_verification_token", "users", ["email_verification_token"])
    op.create_index("ix_users_password_reset_token", "users", ["password_reset_token"])


def downgrade() -> None:
    op.drop_index("ix_users_password_reset_token", "users")
    op.drop_index("ix_users_email_verification_token", "users")
    op.drop_column("users", "password_reset_expires")
    op.drop_column("users", "password_reset_token")
    op.drop_column("users", "email_verification_expires")
    op.drop_column("users", "email_verification_token")
    op.drop_column("users", "email_verified")
    op.drop_index("ix_library_exercises_name", "library_exercises")
    op.drop_table("library_exercises")
