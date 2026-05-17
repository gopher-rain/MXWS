"""add user_no and force_change_password, rename password_hash to password

Revision ID: 20260510_user_fields
Revises:
Create Date: 2026-05-10

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '20260510_user_fields'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 添加 user_no 字段
    op.add_column('t_user', sa.Column('user_no', sa.String(50), nullable=True, comment='用户编号'))

    # 添加 force_change_password 字段
    op.add_column('t_user', sa.Column('force_change_password', sa.Boolean(), nullable=False, server_default='1', comment='首次登录强制修改密码'))

    # 重命名 password_hash 为 password
    op.alter_column('t_user', 'password_hash', new_column_name='password')

    # 添加 user_no 唯一索引（租户内唯一）
    op.create_index('idx_user_user_no', 't_user', ['tenant_id', 'user_no'], unique=True, postgresql_where=sa.text('tenant_id IS NOT NULL AND user_no IS NOT NULL'))


def downgrade() -> None:
    # 删除索引
    op.drop_index('idx_user_user_no', table_name='t_user')

    # 重命名 password 为 password_hash
    op.alter_column('t_user', 'password', new_column_name='password_hash')

    # 删除 force_change_password 字段
    op.drop_column('t_user', 'force_change_password')

    # 删除 user_no 字段
    op.drop_column('t_user', 'user_no')