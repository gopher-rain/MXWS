"""
租户自动生成工具模块

提供租户编码、管理员账号等自动生成功能
"""

import random
import re
from pypinyin import pinyin, Style
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.models.tenant import Tenant


async def generate_tenant_code(db: AsyncSession, tenant_name: str) -> str:
    """
    生成租户编码

    算法：
    1. 使用 pypinyin 将中文名称转换为拼音首字母
    2. 取首字母大写组合作为前缀（最长6个字符）
    3. 查询数据库，获取同前缀的最大序号
    4. 组合生成：{PREFIX}_{三位序号}

    Args:
        db: 数据库会话
        tenant_name: 租户名称

    Returns:
        生成的租户编码，如 YQXNY_001
    """
    # 1. 获取拼音首字母
    pinyin_list = pinyin(tenant_name, style=Style.FIRST_LETTER)
    # 过滤非字母字符，只取字母首字母
    letters = [p[0].upper() for p in pinyin_list if p[0].isalpha()]
    prefix = ''.join(letters)[:6]

    # 如果前缀为空（纯数字或特殊字符名称），使用 TENANT 作为默认前缀
    if not prefix:
        prefix = "TENANT"

    # 2. 查询同前缀最大序号
    result = await db.execute(
        select(Tenant.code)
        .where(and_(Tenant.code.like(f'{prefix}_%'), Tenant.is_deleted == False))
        .order_by(Tenant.code.desc())
        .limit(1)
    )
    max_code = result.scalar_one_or_none()

    # 3. 计算新序号
    if max_code:
        try:
            # 尝试解析序号
            seq_str = max_code.split('_')[1]
            seq = int(seq_str) + 1
        except (IndexError, ValueError):
            seq = 1
    else:
        seq = 1

    return f'{prefix}_{str(seq).zfill(3)}'


def generate_admin_username(tenant_code: str) -> str:
    """
    生成管理员用户名

    格式：{tenant_code_lower}_admin

    Args:
        tenant_code: 租户编码

    Returns:
        管理员用户名，如 yqxny_001_admin
    """
    return f'{tenant_code.lower()}_admin'


def generate_admin_real_name(tenant_name: str) -> str:
    """
    生成管理员真实姓名

    格式：{tenant_name}管理员

    Args:
        tenant_name: 租户名称

    Returns:
        管理员真实姓名，如 油气新能源公司管理员
    """
    return f'{tenant_name}管理员'


def generate_admin_email(username: str) -> str:
    """
    生成管理员邮箱

    格式：{username}@system.local

    Args:
        username: 管理员用户名

    Returns:
        管理员邮箱，如 yqxny_001_admin@system.local
    """
    return f'{username}@system.local'


def generate_initial_password(tenant_code: str) -> str:
    """
    生成初始密码

    格式：{PREFIX}@{四位随机数字}
    - PREFIX: 租户编码前缀部分
    - 四位随机数字：保证安全性

    Args:
        tenant_code: 租户编码

    Returns:
        初始密码，如 YQXNY@5678
    """
    # 获取前缀部分（编码的前半部分）
    prefix = tenant_code.split('_')[0]
    # 生成四位随机数字
    random_digits = ''.join([str(random.randint(0, 9)) for _ in range(4)])
    return f'{prefix}@{random_digits}'


def generate_tenant_password_hash(password: str) -> str:
    """
    为返回给用户的明文密码做标记（仅在创建时返回）

    注意：密码在数据库中存储的是hash值，
    但创建租户时需要返回明文密码给超级管理员，
    以便告知新租户管理员。

    Args:
        password: 明文密码

    Returns:
        明文密码（用于返回给前端）
    """
    return password