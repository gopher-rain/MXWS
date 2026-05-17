"""multi-tenant user support

Revision ID: 20260510_multi_tenant
Revises: 20260510_user_fields
Create Date: 2026-05-10

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID


# revision identifiers, used by Alembic.
revision = '20260510_multi_tenant'
down_revision = '20260510_user_fields'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 1. 创建用户租户关联表
    op.create_table(
        't_user_tenant',
        sa.Column('id', UUID(as_uuid=False), primary_key=True),
        sa.Column('user_id', UUID(as_uuid=False), sa.ForeignKey('t_user.id'), nullable=False),
        sa.Column('tenant_id', UUID(as_uuid=False), sa.ForeignKey('t_tenant.id'), nullable=False),
        sa.Column('status', sa.SmallInteger(), nullable=False, server_default='1'),
        sa.Column('created_at', sa.TIMESTAMP(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
    )
    op.create_index('idx_user_tenant_user', 't_user_tenant', ['user_id'])
    op.create_index('idx_user_tenant_tenant', 't_user_tenant', ['tenant_id'])
    op.create_unique_constraint('uk_user_tenant', 't_user_tenant', ['user_id', 'tenant_id'])

    # 2. 给 t_user_role 添加 tenant_id 字段
    op.add_column('t_user_role', sa.Column('tenant_id', UUID(as_uuid=False), sa.ForeignKey('t_tenant.id'), nullable=True))

    # 3. 删除旧的唯一约束
    op.drop_constraint('uk_user_role', 't_user_role', type_='unique')

    # 4. 创建新的唯一约束（包含 tenant_id）
    op.create_unique_constraint('uk_user_role_tenant', 't_user_role', ['user_id', 'role_id', 'tenant_id'])

    # 5. 添加索引
    op.create_index('idx_user_role_tenant', 't_user_role', ['tenant_id'])

    # 6. 修改 User 表的 tenant_id（移除外键约束，保留字段用于兼容）
    # op.drop_constraint('fk_user_tenant', 't_user', type_='foreignkey')
    # 使 tenant_id 可为空（对于新建的多租户用户）
    op.alter_column('t_user', 'tenant_id', nullable=True)


def downgrade() -> None:
    # 恢复 User 表
    op.alter_column('t_user', 'tenant_id', nullable=False)
    # op.create_foreign_key('fk_user_tenant', 't_user', 't_tenant', ['tenant_id'], ['id'])

    # 删除索引
    op.drop_index('idx_user_role_tenant', table_name='t_user_role')

    # 删除新约束
    op.drop_constraint('uk_user_role_tenant', 't_user_role', type_='unique')

    # 恢复旧约束
    op.create_unique_constraint('uk_user_role', 't_user_role', ['user_id', 'role_id'])

    # 删除 tenant_id 字段
    op.drop_column('t_user_role', 'tenant_id')

    # 删除用户租户关联表
    op.drop_constraint('uk_user_tenant', 't_user_tenant', type_='unique')
    op.drop_index('idx_user_tenant_tenant', table_name='t_user_tenant')
    op.drop_index('idx_user_tenant_user', table_name='t_user_tenant')
    op.drop_table('t_user_tenant')