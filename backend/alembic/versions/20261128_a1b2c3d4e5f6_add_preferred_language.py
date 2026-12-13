"""add_preferred_language

Revision ID: a1b2c3d4e5f6
Revises: f6a8b0c2d4e6
Create Date: 2026-11-28 23:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, None] = 'f6a8b0c2d4e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if 'user_profiles' in inspector.get_table_names():
        columns = [c['name'] for c in inspector.get_columns('user_profiles')]
        if 'preferred_language' not in columns:
            op.add_column(
                'user_profiles',
                sa.Column('preferred_language', sa.String(length=5), nullable=False, server_default='en'),
            )


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if 'user_profiles' in inspector.get_table_names():
        columns = [c['name'] for c in inspector.get_columns('user_profiles')]
        if 'preferred_language' in columns:
            op.drop_column('user_profiles', 'preferred_language')
