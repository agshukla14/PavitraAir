"""add_phase6_indoor_guidance_plans

Revision ID: a2c4e6g8h0j2
Revises: f1a8c9b2d305
Create Date: 2026-11-20 18:25:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a2c4e6g8h0j2'
down_revision: Union[str, None] = 'f1a8c9b2d305'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if 'indoor_guidance_plans' not in existing_tables:
        op.create_table(
            'indoor_guidance_plans',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=False),
            sa.Column('plan_date', sa.String(length=20), nullable=False),
            sa.Column('location_name', sa.String(length=100), nullable=False),
            sa.Column('ventilation_status', sa.String(length=50), nullable=False),
            sa.Column('ventilation_summary', sa.Text(), nullable=True),
            sa.Column('purifier_strategy_summary', sa.Text(), nullable=True),
            sa.Column('overall_status', sa.String(length=50), nullable=True),
            sa.Column('generation_source', sa.String(length=50), nullable=False),
            sa.Column('environmental_context', sa.Text(), nullable=True),
            sa.Column('safety_disclosure', sa.Text(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.Column('updated_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
        )
        op.create_index(op.f('ix_indoor_guidance_plans_id'), 'indoor_guidance_plans', ['id'], unique=False)
        op.create_index(op.f('ix_indoor_guidance_plans_user_id'), 'indoor_guidance_plans', ['user_id'], unique=False)
        op.create_index(op.f('ix_indoor_guidance_plans_plan_date'), 'indoor_guidance_plans', ['plan_date'], unique=False)

    if 'indoor_action_items' not in existing_tables:
        op.create_table(
            'indoor_action_items',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('plan_id', sa.Integer(), nullable=False),
            sa.Column('zone', sa.String(length=50), nullable=False),
            sa.Column('title', sa.String(length=255), nullable=False),
            sa.Column('description', sa.Text(), nullable=False),
            sa.Column('action', sa.Text(), nullable=True),
            sa.Column('rationale', sa.Text(), nullable=True),
            sa.Column('priority', sa.String(length=20), nullable=False),
            sa.Column('is_completed', sa.Boolean(), nullable=False, server_default=sa.text('0')),
            sa.Column('order_index', sa.Integer(), nullable=False, server_default=sa.text('0')),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.Column('updated_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['plan_id'], ['indoor_guidance_plans.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
        )
        op.create_index(op.f('ix_indoor_action_items_id'), 'indoor_action_items', ['id'], unique=False)
        op.create_index(op.f('ix_indoor_action_items_plan_id'), 'indoor_action_items', ['plan_id'], unique=False)
        op.create_index(op.f('ix_indoor_action_items_zone'), 'indoor_action_items', ['zone'], unique=False)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if 'indoor_action_items' in existing_tables:
        op.drop_index(op.f('ix_indoor_action_items_zone'), table_name='indoor_action_items')
        op.drop_index(op.f('ix_indoor_action_items_plan_id'), table_name='indoor_action_items')
        op.drop_index(op.f('ix_indoor_action_items_id'), table_name='indoor_action_items')
        op.drop_table('indoor_action_items')

    if 'indoor_guidance_plans' in existing_tables:
        op.drop_index(op.f('ix_indoor_guidance_plans_plan_date'), table_name='indoor_guidance_plans')
        op.drop_index(op.f('ix_indoor_guidance_plans_user_id'), table_name='indoor_guidance_plans')
        op.drop_index(op.f('ix_indoor_guidance_plans_id'), table_name='indoor_guidance_plans')
        op.drop_table('indoor_guidance_plans')
