"""drop_legacy_user_activities_table

Revision ID: b8c9d0e1f2a3
Revises: a1b2c3d4e5f6
Create Date: 2026-12-12 09:40:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b8c9d0e1f2a3"
down_revision: tuple[str, str] | str | None = ("a1b2c3d4e5f6", "a7b9c1d3e5f7")
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_activities" in inspector.get_table_names():
        indexes = {idx["name"] for idx in inspector.get_indexes("user_activities")}
        for idx_name in ("ix_user_activities_user_id", "ix_user_activities_id"):
            if idx_name in indexes:
                op.drop_index(idx_name, table_name="user_activities")
        op.drop_table("user_activities")


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "user_activities" not in inspector.get_table_names():
        op.create_table(
            "user_activities",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("user_id", sa.Integer(), nullable=False),
            sa.Column("activity_type", sa.String(length=100), nullable=False),
            sa.Column("activity_description", sa.Text(), nullable=True),
            sa.Column("estimated_co2_saved", sa.Float(), nullable=False),
            sa.Column("created_at", sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_user_activities_id", "user_activities", ["id"], unique=False)
        op.create_index("ix_user_activities_user_id", "user_activities", ["user_id"], unique=False)
