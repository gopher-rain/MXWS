"""add workspace menu

Revision ID: 20260517_workspace_menu
Revises: 20260513_user_last_login_tenant
Create Date: 2026-05-17

"""
from alembic import op


# revision identifiers, used by Alembic.
revision = '20260517_workspace_menu'
down_revision = 'user_last_login_tenant'
branch_labels = None
depends_on = None


def upgrade():
    # 添加工作空间菜单
    op.execute("""
        INSERT INTO t_menu (id, name, code, path, icon, sort, status, created_at, updated_at, is_deleted) VALUES
        ('a0000005-0000-0000-0000-000000000001', '工作空间', 'workspace', '/workspace/list', 'lucide:layout-dashboard', 5, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, false)
    """)


def downgrade():
    # 删除工作空间菜单
    op.execute("""
        DELETE FROM t_menu WHERE code = 'workspace'
    """)