"""fix user_role unique constraint - one role per tenant

Revision ID: fix_user_role_uk
Revises: menu_tenant_menu
Create Date: 2026-05-13

业务规则：一个用户在一个租户下只能有一个角色
修改唯一约束：从 (user_id, role_id, tenant_id) 改为 (user_id, tenant_id)

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID


# revision identifiers, used by Alembic.
revision = 'fix_user_role_uk'
down_revision = 'menu_tenant_menu'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. 清理脏数据：删除同一用户在同一租户下的多余角色记录
    # 保留每组中 created_at 最新的一条
    op.execute("""
        DELETE FROM t_user_role
        WHERE tenant_id IS NOT NULL
          AND id NOT IN (
            SELECT DISTINCT ON (user_id, tenant_id) id
            FROM t_user_role
            WHERE tenant_id IS NOT NULL
            ORDER BY user_id, tenant_id, created_at DESC
          )
    """)

    # 2. 删除旧的唯一约束（包含 role_id）
    op.drop_constraint('uk_user_role_tenant', 't_user_role', type_='unique')

    # 3. 创建新的唯一约束（不包含 role_id，确保一个用户在一个租户下只有一个角色）
    op.create_unique_constraint('uk_user_role_tenant_user', 't_user_role', ['user_id', 'tenant_id'])


def downgrade() -> None:
    # 删除新约束
    op.drop_constraint('uk_user_role_tenant_user', 't_user_role', type_='unique')

    # 恢复旧约束
    op.create_unique_constraint('uk_user_role_tenant', 't_user_role', ['user_id', 'role_id', 'tenant_id'])