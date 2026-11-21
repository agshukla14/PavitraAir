"""add_phase7_sustainability_action_logs

Revision ID: b3d5f7h9j1l3
Revises: a2c4e6g8h0j2
Create Date: 2026-11-21 09:47:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b3d5f7h9j1l3'
down_revision: Union[str, None] = 'a2c4e6g8h0j2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if 'sustainability_action_logs' not in existing_tables:
        op.create_table(
            'sustainability_action_logs',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=False),
            sa.Column('action_type', sa.String(length=50), nullable=False, server_default='commute_switch'),
            sa.Column('title', sa.String(length=255), nullable=False),
            sa.Column('baseline_mode', sa.String(length=50), nullable=False),
            sa.Column('switched_mode', sa.String(length=50), nullable=False),
            sa.Column('distance_km', sa.Float(), nullable=False),
            sa.Column('co2_saved_kg', sa.Float(), nullable=False),
            sa.Column('note', sa.Text(), nullable=True),
            sa.Column('logged_at', sa.DateTime(), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=False),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id'),
        )
        op.create_index(op.f('ix_sustainability_action_logs_id'), 'sustainability_action_logs', ['id'], unique=False)
        op.create_index(op.f('ix_sustainability_action_logs_user_id'), 'sustainability_action_logs', ['user_id'], unique=False)
        op.create_index(op.f('ix_sustainability_action_logs_logged_at'), 'sustainability_action_logs', ['logged_at'], unique=False)


def downgrade() -> None:
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if 'sustainability_action_logs' in existing_tables:
        op.drop_index(op.f('ix_sustainability_action_logs_logged_at'), table_name='sustainability_action_logs')
        op.drop_index(op.f('ix_sustainability_action_logs_user_id'), table_name='sustainability_action_logs')
        op.drop_index(op.f('ix_sustainability_action_logs_id'), table_name='sustainability_action_logs')
        op.drop_table('sustainability_action_logs')
