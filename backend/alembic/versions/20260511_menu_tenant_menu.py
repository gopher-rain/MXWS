"""add menu and tenant_menu tables

Revision ID: menu_tenant_menu
Revises: 20260510_multi_tenant
Create Date: 2026-05-11

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID


# revision identifiers, used by Alembic.
revision = 'menu_tenant_menu'
down_revision = '20260510_multi_tenant'
branch_labels = None
depends_on = None


def upgrade():
    # 创建菜单表
    op.create_table(
        't_menu',
        sa.Column('id', UUID(as_uuid=False), primary_key=True),
        sa.Column('name', sa.String(100), nullable=False, comment='菜单名称'),
        sa.Column('code', sa.String(100), nullable=False, unique=True, comment='菜单编码'),
        sa.Column('path', sa.String(200), nullable=False, comment='路由路径'),
        sa.Column('icon', sa.String(100), nullable=True, comment='图标名称'),
        sa.Column('sort', sa.Integer(), nullable=False, server_default='0', comment='排序'),
        sa.Column('parent_id', UUID(as_uuid=False), nullable=True, comment='父菜单ID'),
        sa.Column('status', sa.SmallInteger(), nullable=False, server_default='1', comment='状态'),
        sa.Column('created_at', sa.TIMESTAMP(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP'), comment='创建时间'),
        sa.Column('updated_at', sa.TIMESTAMP(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP'), comment='更新时间'),
        sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='false', comment='是否删除'),
    )

    # 创建租户菜单关联表
    op.create_table(
        't_tenant_menu',
        sa.Column('id', UUID(as_uuid=False), primary_key=True),
        sa.Column('tenant_id', UUID(as_uuid=False), sa.ForeignKey('t_tenant.id'), nullable=False, comment='租户ID'),
        sa.Column('menu_id', UUID(as_uuid=False), sa.ForeignKey('t_menu.id'), nullable=False, comment='菜单ID'),
        sa.Column('status', sa.SmallInteger(), nullable=False, server_default='1', comment='状态'),
        sa.Column('created_at', sa.TIMESTAMP(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP'), comment='创建时间'),
    )

    # 创建唯一索引
    op.create_index('uk_tenant_menu', 't_tenant_menu', ['tenant_id', 'menu_id'], unique=True)

    # 插入初始菜单数据
    op.execute("""
        INSERT INTO t_menu (id, name, code, path, icon, sort, status, created_at, updated_at, is_deleted) VALUES
        ('a0000001-0000-0000-0000-000000000001', '租户管理', 'tenant', '/tenant/list', 'lucide:building-2', 1, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, false),
        ('a0000002-0000-0000-0000-000000000001', '用户管理', 'user', '/user/list', 'lucide:users', 2, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, false),
        ('a0000003-0000-0000-0000-000000000001', '角色权限', 'role', '/role/list', 'lucide:key', 3, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, false),
        ('a0000004-0000-0000-0000-000000000001', '个人设置', 'profile', '/settings/profile', 'lucide:user-cog', 4, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, false)
    """)


def downgrade():
    op.drop_index('uk_tenant_menu', 't_tenant_menu')
    op.drop_table('t_tenant_menu')
    op.drop_table('t_menu')