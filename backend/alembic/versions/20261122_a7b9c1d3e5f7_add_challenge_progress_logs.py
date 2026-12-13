"""add_challenge_progress_logs

Revision ID: a7b9c1d3e5f7
Revises: f6a8b0c2d4e6
Create Date: 2026-11-22 20:55:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a7b9c1d3e5f7'
down_revision: Union[str, None] = 'f6a8b0c2d4e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if 'challenge_progress_logs' not in inspector.get_table_names():
        op.create_table(
            'challenge_progress_logs',
            sa.Column('id', sa.Integer(), primary_key=True, index=True),
            sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
            sa.Column('challenge_id', sa.Integer(), sa.ForeignKey('community_challenges.id', ondelete='CASCADE'), nullable=False),
            sa.Column('participation_id', sa.Integer(), sa.ForeignKey('challenge_participations.id', ondelete='CASCADE'), nullable=True),
            sa.Column('increment', sa.Float(), nullable=False),
            sa.Column('logged_at', sa.DateTime(), nullable=False, default=sa.func.now()),
        )
        op.create_index(
            'ix_challenge_progress_logs_user_challenge_date',
            'challenge_progress_logs',
            ['user_id', 'challenge_id', 'logged_at']
        )
        op.create_index(
            'ix_challenge_progress_logs_user_id',
            'challenge_progress_logs',
            ['user_id']
        )
        op.create_index(
            'ix_challenge_progress_logs_challenge_id',
            'challenge_progress_logs',
            ['challenge_id']
        )


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    if 'challenge_progress_logs' in inspector.get_table_names():
        op.drop_table('challenge_progress_logs')
