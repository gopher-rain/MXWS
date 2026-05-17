"""
API依赖注入

提供认证、数据库会话等依赖
"""

from typing import Optional, List
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.database import get_db
from app.core.security import decode_token
from app.core.redis import is_token_blacklisted
from app.models.user import User
from app.models.role import Role
from app.models.permission import Permission
from app.models.user_role import UserRole
from app.models.user_tenant import UserTenant
from app.models.role_permission import RolePermission
from app.models.tenant import Tenant
from app.schemas.auth import UserInfo


# HTTP Bearer认证
security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    获取当前登录用户

    从Token中解析用户信息，验证Token有效性
    """
    token = credentials.credentials
    print(f"DEBUG: Received token: {token[:50]}...")

    # 解码Token
    payload = decode_token(token)
    print(f"DEBUG: Decoded payload: {payload}")
    if payload is None:
        print(f"DEBUG: Token decode failed")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": 40101, "message": "未登录或Token失效"},
        )

    # 检查Token类型
    print(f"DEBUG: Token type: {payload.get('type')}")
    if payload.get("type") != "access":
        print(f"DEBUG: Token type mismatch")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": 40102, "message": "Token类型错误"},
        )

    user_id = payload.get("sub")
    tenant_id = payload.get("tenant_id")
    jti = payload.get("jti")
    print(f"DEBUG: user_id={user_id}, tenant_id={tenant_id}, jti={jti}")

    # 检查黑名单
    print(f"DEBUG: Checking blacklist...")
    try:
        is_blacklisted = await is_token_blacklisted(user_id, tenant_id, jti)
        print(f"DEBUG: Blacklisted: {is_blacklisted}")
        if is_blacklisted:
            print(f"DEBUG: Token is blacklisted")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": 40101, "message": "Token已失效"},
            )
    except Exception as e:
        print(f"DEBUG: Blacklist check failed: {e}")
        # 如果黑名单检查失败，继续处理（Redis不可用时）
        pass

    # 查询用户
    print(f"DEBUG: Querying user...")
    result = await db.execute(select(User).where(User.id == user_id, User.is_deleted == False))
    user = result.scalar_one_or_none()
    print(f"DEBUG: User found: {user is not None}")

    if user is None:
        print(f"DEBUG: User not found")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": 40101, "message": "用户不存在"},
        )

    # 检查用户状态
    print(f"DEBUG: User status: {user.status}")
    if user.status == 0:
        print(f"DEBUG: User disabled")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": 40105, "message": "用户已禁用"},
        )

    # 检查账号锁定
    print(f"DEBUG: User locked: {user.is_locked}")
    if user.is_locked:
        print(f"DEBUG: User is locked")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": 40104, "message": "账号已锁定"},
        )

    print(f"DEBUG: Returning user successfully")
    return user


async def _check_is_super_admin(db: AsyncSession, user_id: str) -> bool:
    """检查用户是否是超级管理员（拥有SUPER_ADMIN角色）"""
    # 查询用户是否有 SUPER_ADMIN 角色（系统角色，tenant_id=NULL）
    result = await db.execute(
        select(UserRole).join(Role, UserRole.role_id == Role.id).where(
            and_(
                UserRole.user_id == user_id,
                Role.code == "SUPER_ADMIN",
                Role.is_deleted == False,
            )
        )
    )
    return result.scalar_one_or_none() is not None


async def _get_user_permissions(db: AsyncSession, user_id: str, tenant_id: Optional[str] = None) -> List[str]:
    """获取用户权限列表

    Args:
        db: 数据库会话
        user_id: 用户ID
        tenant_id: 租户ID（超级管理员为None，普通用户需要指定）

    Returns:
        权限编码列表
    """
    # 检查是否是超级管理员
    is_super_admin = await _check_is_super_admin(db, user_id)
    if is_super_admin:
        # 超级管理员拥有所有权限
        result = await db.execute(select(Permission.code))
        return [row[0] for row in result.all()]

    # 普通用户：查询指定租户下的角色权限
    if tenant_id is None:
        # 没有租户上下文的普通用户，没有权限
        return []

    # 查询用户在该租户下的角色
    roles_result = await db.execute(
        select(Role).join(UserRole, Role.id == UserRole.role_id).where(
            and_(
                UserRole.user_id == user_id,
                UserRole.tenant_id == tenant_id,
                Role.is_deleted == False,
            )
        )
    )
    roles = roles_result.scalars().all()

    # 获取所有角色的权限（并集）
    permissions_set = set()
    for role in roles:
        perms_result = await db.execute(
            select(Permission.code)
            .join(RolePermission, Permission.id == RolePermission.permission_id)
            .where(RolePermission.role_id == role.id)
        )
        for perm_code in perms_result.scalars().all():
            permissions_set.add(perm_code)

    return list(permissions_set)


async def _get_user_roles(db: AsyncSession, user_id: str, tenant_id: Optional[str] = None) -> List[str]:
    """获取用户角色编码列表

    Args:
        db: 数据库会话
        user_id: 用户ID
        tenant_id: 租户ID（超级管理员返回所有角色，普通用户返回指定租户的角色）

    Returns:
        角色编码列表
    """
    # 检查是否是超级管理员
    is_super_admin = await _check_is_super_admin(db, user_id)
    if is_super_admin:
        result = await db.execute(select(Role.code).where(Role.is_deleted == False))
        return [row[0] for row in result.all()]

    # 普通用户：查询指定租户下的角色
    if tenant_id is None:
        return []

    result = await db.execute(
        select(Role.code).join(UserRole, Role.id == UserRole.role_id).where(
            and_(
                UserRole.user_id == user_id,
                UserRole.tenant_id == tenant_id,
                Role.is_deleted == False,
            )
        )
    )
    return [row[0] for row in result.all()]


async def get_current_user_info(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> UserInfo:
    """获取当前用户信息（包含权限）"""
    # 从 token payload 获取租户ID（登录时设置的）
    token = credentials.credentials
    payload = decode_token(token)
    token_tenant_id = payload.get("tenant_id") if payload else None

    # 检查是否是超级管理员
    is_super_admin = await _check_is_super_admin(db, user.id)

    # 确定租户ID：使用 token 中的 tenant_id（登录时设置）
    # 超级管理员的 token_tenant_id 为 None
    tenant_id = None if is_super_admin else token_tenant_id

    # 获取用户角色和权限
    roles = await _get_user_roles(db, user.id, tenant_id)
    permissions = await _get_user_permissions(db, user.id, tenant_id)

    # 获取租户名称
    tenant_name = None
    if tenant_id:
        result = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
        tenant = result.scalar_one_or_none()
        tenant_name = tenant.name if tenant else None

    return UserInfo(
        id=user.id,
        username=user.username,
        real_name=user.real_name,
        tenant_id=tenant_id,
        tenant_name=tenant_name,
        roles=roles,
        permissions=permissions,
    )


def check_permission(permission_code: str):
    """
    权限检查装饰器

    Args:
        permission_code: 需要的权限编码

    Returns:
        依赖函数
    """
    async def permission_checker(
        user_info: UserInfo = Depends(get_current_user_info),
    ) -> UserInfo:
        # 超级管理员（有SUPER_ADMIN角色）拥有所有权限
        if "SUPER_ADMIN" in user_info.roles:
            return user_info

        # 检查权限
        if permission_code not in user_info.permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": 40301, "message": "无权限访问"},
            )

        return user_info

    return Depends(permission_checker)


async def get_tenant_id(
    user: User = Depends(get_current_user),
) -> Optional[str]:
    """获取当前用户的租户ID"""
    return user.tenant_id


async def require_super_admin(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> User:
    """要求超级管理员权限（通过角色判断）"""
    is_super_admin = await _check_is_super_admin(db, user.id)
    if not is_super_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40302, "message": "需要超级管理员权限"},
        )
    return user