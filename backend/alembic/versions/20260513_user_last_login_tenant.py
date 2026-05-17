"""添加用户最后登录租户ID字段

Revision ID: user_last_login_tenant
Revises: fix_user_role_uk
Create Date: 2026-05-13

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'user_last_login_tenant'
down_revision = 'fix_user_role_uk'
branch_labels = None
depends_on = None


def upgrade():
    # 添加 last_login_tenant_id 字段
    op.add_column(
        't_user',
        sa.Column(
            'last_login_tenant_id',
            postgresql.UUID(as_uuid=False),
            sa.ForeignKey('t_tenant.id'),
            nullable=True,
            comment='最后登录租户ID'
        )
    )


def downgrade():
    # 移除 last_login_tenant_id 字段
    op.drop_column('t_user', 'last_login_tenant_id')