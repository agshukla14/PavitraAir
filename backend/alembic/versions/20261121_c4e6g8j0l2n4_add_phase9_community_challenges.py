"""add_phase9_community_challenges

Revision ID: c4e6g8j0l2n4
Revises: b3d5f7h9j1l3
Create Date: 2026-11-21 12:50:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c4e6g8j0l2n4'
down_revision: Union[str, None] = 'b3d5f7h9j1l3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    # 1. Update or create community_challenges table
    if 'community_challenges' not in existing_tables:
        op.create_table(
            'community_challenges',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('slug', sa.String(length=100), nullable=False),
            sa.Column('title', sa.String(length=255), nullable=False),
            sa.Column('description', sa.Text(), nullable=False),
            sa.Column('category', sa.String(length=50), nullable=False),
            sa.Column('target_value', sa.Float(), nullable=False),
            sa.Column('unit', sa.String(length=50), nullable=False),
            sa.Column('co2_impact_per_unit_kg', sa.Float(), nullable=False, server_default='0.0'),
            sa.Column('duration_days', sa.Integer(), nullable=False, server_default='30'),
            sa.Column('difficulty', sa.String(length=20), nullable=False, server_default='medium'),
            sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column('start_date', sa.DateTime(), nullable=True),
            sa.Column('end_date', sa.DateTime(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.PrimaryKeyConstraint('id'),
        )
        op.create_index(op.f('ix_community_challenges_id'), 'community_challenges', ['id'], unique=False)
        op.create_index(op.f('ix_community_challenges_slug'), 'community_challenges', ['slug'], unique=True)
    else:
        existing_cols = {col['name'] for col in inspector.get_columns('community_challenges')}
        with op.batch_alter_table('community_challenges') as batch_op:
            if 'slug' not in existing_cols:
                batch_op.add_column(sa.Column('slug', sa.String(length=100), nullable=True))
                batch_op.create_index('ix_community_challenges_slug', ['slug'], unique=True)
            if 'category' not in existing_cols:
                batch_op.add_column(sa.Column('category', sa.String(length=50), nullable=False, server_default='transport'))
            if 'target_value' not in existing_cols:
                batch_op.add_column(sa.Column('target_value', sa.Float(), nullable=False, server_default='10.0'))
            if 'unit' not in existing_cols:
                batch_op.add_column(sa.Column('unit', sa.String(length=50), nullable=False, server_default='trips'))
            if 'co2_impact_per_unit_kg' not in existing_cols:
                batch_op.add_column(sa.Column('co2_impact_per_unit_kg', sa.Float(), nullable=False, server_default='0.0'))
            if 'duration_days' not in existing_cols:
                batch_op.add_column(sa.Column('duration_days', sa.Integer(), nullable=False, server_default='30'))
            if 'difficulty' not in existing_cols:
                batch_op.add_column(sa.Column('difficulty', sa.String(length=20), nullable=False, server_default='medium'))
            if 'is_active' not in existing_cols:
                batch_op.add_column(sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()))

    # 2. Create challenge_participations table
    if 'challenge_participations' not in existing_tables:
        op.create_table(
            'challenge_participations',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=False),
            sa.Column('challenge_id', sa.Integer(), nullable=False),
            sa.Column('progress_value', sa.Float(), nullable=False, server_default='0.0'),
            sa.Column('is_completed', sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column('joined_at', sa.DateTime(), nullable=False),
            sa.Column('completed_at', sa.DateTime(), nullable=True),
            sa.Column('updated_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['challenge_id'], ['community_challenges.id'], ondelete='CASCADE'),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('user_id', 'challenge_id', name='uq_user_challenge')
        )
        op.create_index(op.f('ix_challenge_participations_id'), 'challenge_participations', ['id'], unique=False)
        op.create_index(op.f('ix_challenge_participations_user_id'), 'challenge_participations', ['user_id'], unique=False)
        op.create_index(op.f('ix_challenge_participations_challenge_id'), 'challenge_participations', ['challenge_id'], unique=False)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if 'challenge_participations' in existing_tables:
        op.drop_index(op.f('ix_challenge_participations_challenge_id'), table_name='challenge_participations')
        op.drop_index(op.f('ix_challenge_participations_user_id'), table_name='challenge_participations')
        op.drop_index(op.f('ix_challenge_participations_id'), table_name='challenge_participations')
        op.drop_table('challenge_participations')
