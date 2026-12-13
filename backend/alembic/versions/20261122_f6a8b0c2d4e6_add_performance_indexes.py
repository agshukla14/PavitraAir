"""add_performance_indexes

Revision ID: f6a8b0c2d4e6
Revises: e5f7a9c1b3d5
Create Date: 2026-11-22 17:15:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f6a8b0c2d4e6'
down_revision: Union[str, None] = 'e5f7a9c1b3d5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)

    # 1. Index on daily_action_plans (user_id, plan_date)
    existing_plan_indexes = {idx['name'] for idx in inspector.get_indexes('daily_action_plans')} if 'daily_action_plans' in inspector.get_table_names() else set()
    if 'ix_daily_action_plans_user_date' not in existing_plan_indexes:
        try:
            op.create_index(
                'ix_daily_action_plans_user_date',
                'daily_action_plans',
                ['user_id', 'plan_date'],
                unique=False
            )
        except Exception:
            pass

    # 2. Index on indoor_guidance_plans (user_id, plan_date)
    existing_indoor_indexes = {idx['name'] for idx in inspector.get_indexes('indoor_guidance_plans')} if 'indoor_guidance_plans' in inspector.get_table_names() else set()
    if 'ix_indoor_guidance_plans_user_date' not in existing_indoor_indexes:
        try:
            op.create_index(
                'ix_indoor_guidance_plans_user_date',
                'indoor_guidance_plans',
                ['user_id', 'plan_date'],
                unique=False
            )
        except Exception:
            pass

    # 3. Index on sustainability_action_logs (user_id, logged_at)
    existing_impact_indexes = {idx['name'] for idx in inspector.get_indexes('sustainability_action_logs')} if 'sustainability_action_logs' in inspector.get_table_names() else set()
    if 'ix_sustainability_logs_user_logged_at' not in existing_impact_indexes:
        try:
            op.create_index(
                'ix_sustainability_logs_user_logged_at',
                'sustainability_action_logs',
                ['user_id', 'logged_at'],
                unique=False
            )
        except Exception:
            pass


def downgrade() -> None:
    try:
        op.drop_index('ix_sustainability_logs_user_logged_at', table_name='sustainability_action_logs')
    except Exception:
        pass
    try:
        op.drop_index('ix_indoor_guidance_plans_user_date', table_name='indoor_guidance_plans')
    except Exception:
        pass
    try:
        op.drop_index('ix_daily_action_plans_user_date', table_name='daily_action_plans')
    except Exception:
        pass
