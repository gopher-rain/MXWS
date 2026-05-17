"""
创建超级管理员脚本

用于在数据库初始化后创建超级管理员账号
"""

import asyncio
import sys
import os

# 添加项目路径
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import select
from app.core.database import async_session_maker
from app.core.security import get_password_hash
from app.models.user import User
from app.models.role import Role
from app.models.user_role import UserRole
import uuid


async def create_super_admin(username: str, password: str, real_name: str, email: str = None):
    """创建超级管理员"""
    async with async_session_maker() as session:
        # 检查是否已存在
        result = await session.execute(
            select(User).where(User.username == username)
        )
        existing_user = result.scalar_one_or_none()

        if existing_user:
            print(f"用户 {username} 已存在")
            return

        # 获取超级管理员角色
        result = await session.execute(
            select(Role).where(Role.code == "SUPER_ADMIN")
        )
        super_admin_role = result.scalar_one_or_none()

        if not super_admin_role:
            print("超级管理员角色不存在，请先执行数据库初始化脚本")
            return

        # 创建用户
        user_id = str(uuid.uuid4())
        user = User(
            id=user_id,
            tenant_id=None,  # 超级管理员无租户
            username=username,
            password=get_password_hash(password),
            real_name=real_name,
            email=email,
            status=1,
        )
        session.add(user)

        # 分配角色
        user_role = UserRole(
            id=str(uuid.uuid4()),
            user_id=user_id,
            role_id=super_admin_role.id,
        )
        session.add(user_role)

        await session.commit()
        print(f"超级管理员 {username} 创建成功")


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="创建超级管理员")
    parser.add_argument("--username", default="admin", help="用户名")
    parser.add_argument("--password", default="Admin@123", help="密码")
    parser.add_argument("--real-name", default="超级管理员", help="真实姓名")
    parser.add_argument("--email", default="admin@mxws.local", help="邮箱")

    args = parser.parse_args()

    asyncio.run(create_super_admin(
        username=args.username,
        password=args.password,
        real_name=args.real_name,
        email=args.email,
    ))