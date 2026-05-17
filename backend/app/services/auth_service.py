"""
认证服务

提供登录、登出、Token刷新等业务逻辑
"""

from datetime import datetime, timedelta, timezone
from typing import Optional, List
import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.core.config import settings
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    validate_password_strength,
)
from app.core.redis import add_token_to_blacklist
from app.models.user import User
from app.models.tenant import Tenant
from app.models.role import Role
from app.models.permission import Permission
from app.models.user_role import UserRole
from app.models.user_tenant import UserTenant
from app.models.role_permission import RolePermission
from app.models.menu import Menu
from app.models.tenant_menu import TenantMenu
from app.schemas.auth import LoginResponse, UserInfo, UserTenantInfo


class AuthService:
    """认证服务类"""

    async def _check_is_super_admin(self, db: AsyncSession, user_id: str) -> bool:
        """检查用户是否是超级管理员（拥有SUPER_ADMIN角色）"""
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

    async def _get_user_permissions(
        self, db: AsyncSession, user_id: str, tenant_id: Optional[str] = None, is_super_admin: bool = False
    ) -> List[str]:
        """获取用户权限列表

        权限逻辑：
        - 超级管理员：拥有所有权限
        - 其他用户：租户菜单权限 ∩ 角色权限
        """
        if is_super_admin:
            # 超级管理员拥有所有权限
            result = await db.execute(select(Permission.code))
            return [row[0] for row in result.all()]

        if tenant_id is None:
            return []

        # 1. 获取租户启用的菜单模块
        tenant_menus_result = await db.execute(
            select(Menu.code)
            .join(TenantMenu, Menu.id == TenantMenu.menu_id)
            .where(
                and_(
                    TenantMenu.tenant_id == tenant_id,
                    TenantMenu.status == 1,
                    Menu.is_deleted == False,
                    Menu.status == 1,
                )
            )
        )
        tenant_modules = [row[0] for row in tenant_menus_result.all()]

        if not tenant_modules:
            # 租户没有启用任何菜单，则用户没有任何权限
            return []

        # 2. 获取租户菜单对应的权限（权限的 module 在租户菜单模块列表中）
        tenant_perms_result = await db.execute(
            select(Permission.code).where(
                and_(
                    Permission.module.in_(tenant_modules),
                )
            )
        )
        tenant_permissions = set(row[0] for row in tenant_perms_result.all())

        # 3. 获取用户在该租户下的角色权限（仅启用角色）
        roles_result = await db.execute(
            select(Role).join(UserRole, Role.id == UserRole.role_id).where(
                and_(
                    UserRole.user_id == user_id,
                    UserRole.tenant_id == tenant_id,
                    Role.is_deleted == False,
                    Role.status == 1,  # 仅启用角色
                )
            )
        )
        roles = roles_result.scalars().all()

        role_permissions = set()
        for role in roles:
            perms_result = await db.execute(
                select(Permission.code)
                .join(RolePermission, Permission.id == RolePermission.permission_id)
                .where(RolePermission.role_id == role.id)
            )
            for perm_code in perms_result.scalars().all():
                role_permissions.add(perm_code)

        # 4. 取交集：租户菜单权限 ∩ 角色权限
        final_permissions = tenant_permissions.intersection(role_permissions)

        return list(final_permissions)

    async def _get_user_roles(
        self, db: AsyncSession, user_id: str, tenant_id: Optional[str] = None, is_super_admin: bool = False
    ) -> List[str]:
        """获取用户角色编码列表（仅启用的角色）"""
        if is_super_admin:
            result = await db.execute(
                select(Role.code).where(and_(Role.is_deleted == False, Role.status == 1))
            )
            # 去重：可能有多个租户有同名角色
            return list(set(row[0] for row in result.all()))

        if tenant_id is None:
            return []

        result = await db.execute(
            select(Role.code).join(UserRole, Role.id == UserRole.role_id).where(
                and_(
                    UserRole.user_id == user_id,
                    UserRole.tenant_id == tenant_id,
                    Role.is_deleted == False,
                    Role.status == 1,  # 仅启用角色
                )
            )
        )
        return [row[0] for row in result.all()]

    async def _get_user_role_names(
        self, db: AsyncSession, user_id: str, tenant_id: Optional[str] = None, is_super_admin: bool = False
    ) -> List[str]:
        """获取用户角色名称列表（仅启用的角色）"""
        if is_super_admin:
            result = await db.execute(
                select(Role.name).where(and_(Role.is_deleted == False, Role.status == 1))
            )
            # 去重：可能有多个租户有同名角色
            return list(set(row[0] for row in result.all()))

        if tenant_id is None:
            return []

        result = await db.execute(
            select(Role.name).join(UserRole, Role.id == UserRole.role_id).where(
                and_(
                    UserRole.user_id == user_id,
                    UserRole.tenant_id == tenant_id,
                    Role.is_deleted == False,
                    Role.status == 1,  # 仅启用角色
                )
            )
        )
        return [row[0] for row in result.all()]

    async def _get_user_tenants(self, db: AsyncSession, user_id: str) -> List[UserTenantInfo]:
        """获取用户所属的所有租户列表"""
        result = await db.execute(
            select(Tenant).join(UserTenant, Tenant.id == UserTenant.tenant_id).where(
                and_(
                    UserTenant.user_id == user_id,
                    Tenant.is_deleted == False,
                    Tenant.status == 1,
                )
            )
        )
        tenants = result.scalars().all()
        return [
            UserTenantInfo(
                tenant_id=str(tenant.id),
                tenant_name=tenant.name,
                tenant_code=tenant.code,
            )
            for tenant in tenants
        ]

    async def login(
        self,
        db: AsyncSession,
        username: str,
        password: str,
        ip_address: Optional[str] = None,
    ) -> LoginResponse:
        """
        用户登录

        Args:
            db: 数据库会话
            username: 用户名
            password: 密码
            ip_address: 登录IP

        Returns:
            LoginResponse: 登录响应（Token和用户信息）
        """
        # 查询用户
        result = await db.execute(
            select(User).where(
                and_(User.username == username, User.is_deleted == False)
            )
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        # 检查用户状态
        if user.status == 0:
            raise ValueError("用户已禁用")

        # 检查账号锁定
        if user.is_locked:
            raise ValueError(f"账号已锁定，请等待至{user.lock_until.strftime('%H:%M')}后重试")

        # 验证密码
        print(f"DEBUG: Verifying password - password length: {len(password)}, hash length: {len(user.password)}")
        print(f"DEBUG: password repr: {repr(password)}")
        print(f"DEBUG: hash repr: {repr(user.password)}")
        if not verify_password(password, user.password):
            # 更新登录失败次数
            user.login_fail_count += 1
            if user.login_fail_count >= settings.LOGIN_FAILED_LIMIT:
                user.lock_until = datetime.utcnow() + timedelta(seconds=settings.LOGIN_LOCK_TIME)
                await db.commit()
                raise ValueError(f"登录失败次数过多，账号已锁定{settings.LOGIN_LOCK_TIME//60}分钟")

            await db.commit()
            raise ValueError(f"密码错误，剩余尝试次数：{settings.LOGIN_FAILED_LIMIT - user.login_fail_count}")

        # 登录成功，重置失败次数
        user.login_fail_count = 0
        user.lock_until = None
        user.last_login_at = datetime.utcnow()
        user.last_login_ip = ip_address
        await db.commit()

        # 检查是否是超级管理员（密码验证后才能检查角色）
        is_super_admin = await self._check_is_super_admin(db, user.id)

        # 确定登录租户ID
        login_tenant_id = None
        tenant_name = None

        if is_super_admin:
            # 超级管理员登录，tenant_id 为 None
            login_tenant_id = None
        else:
            # 获取用户所属的所有租户
            user_tenants = await self._get_user_tenants(db, user.id)

            if len(user_tenants) == 0:
                raise ValueError("用户未关联任何租户")

            # 优先使用上次登录的租户
            if user.last_login_tenant_id:
                # 检查上次登录的租户是否仍然有效
                last_tenant = next(
                    (t for t in user_tenants if t.tenant_id == str(user.last_login_tenant_id)),
                    None
                )
                if last_tenant:
                    login_tenant_id = user.last_login_tenant_id
                    tenant_name = last_tenant.tenant_name
                else:
                    # 上次登录的租户已失效，使用第一个租户
                    login_tenant_id = user_tenants[0].tenant_id
                    tenant_name = user_tenants[0].tenant_name
            else:
                # 第一次登录，使用第一个租户
                login_tenant_id = user_tenants[0].tenant_id
                tenant_name = user_tenants[0].tenant_name

            # 验证租户状态
            tenant_result = await db.execute(
                select(Tenant).where(Tenant.id == login_tenant_id)
            )
            tenant = tenant_result.scalar_one_or_none()
            if tenant:
                if tenant.status == 0:
                    raise ValueError("租户已禁用")
                if tenant.expire_time and tenant.expire_time < datetime.utcnow():
                    raise ValueError("租户已过期")
                tenant_name = tenant.name

        # 更新用户的最后登录租户
        user.last_login_tenant_id = login_tenant_id
        await db.commit()

        # 获取用户角色和权限
        roles = await self._get_user_roles(db, user.id, login_tenant_id, is_super_admin)
        role_names = await self._get_user_role_names(db, user.id, login_tenant_id, is_super_admin)
        permissions = await self._get_user_permissions(db, user.id, login_tenant_id, is_super_admin)

        # 检查非超级管理员是否有有效角色
        if not is_super_admin and len(roles) == 0:
            raise ValueError("用户无有效角色，无法登录")

        # 生成Token
        access_token = create_access_token(
            subject=user.id,
            tenant_id=login_tenant_id,
            roles=roles,
            permissions=permissions,
        )
        refresh_token = create_refresh_token(
            subject=user.id,
            tenant_id=login_tenant_id,
        )

        # 获取用户所属的所有租户列表
        tenants = await self._get_user_tenants(db, user.id) if not is_super_admin else []

        return LoginResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            user=UserInfo(
                id=user.id,
                username=user.username,
                real_name=user.real_name,
                tenant_id=str(login_tenant_id) if login_tenant_id else None,
                tenant_name=tenant_name,
                roles=roles,
                role_names=role_names,
                permissions=permissions,
                force_change_password=user.force_change_password,
                tenants=tenants,
            ),
        )

    async def switch_tenant(
        self,
        db: AsyncSession,
        user: User,
        tenant_id: str,
    ):
        """
        切换租户

        Args:
            db: 数据库会话
            user: 用户对象
            tenant_id: 目标租户ID

        Returns:
            新的Token和用户信息
        """
        # 检查是否是超级管理员
        is_super_admin = await self._check_is_super_admin(db, user.id)

        if is_super_admin:
            raise ValueError("超级管理员不支持切换租户")

        # 检查用户是否属于该租户
        user_tenant_result = await db.execute(
            select(UserTenant).where(
                and_(
                    UserTenant.user_id == user.id,
                    UserTenant.tenant_id == tenant_id,
                )
            )
        )
        if user_tenant_result.scalar_one_or_none() is None:
            raise ValueError("您不属于该租户")

        # 检查租户状态
        tenant_result = await db.execute(
            select(Tenant).where(Tenant.id == tenant_id)
        )
        tenant = tenant_result.scalar_one_or_none()
        if tenant is None:
            raise ValueError("租户不存在")
        if tenant.status == 0:
            raise ValueError("租户已禁用")
        if tenant.expire_time and tenant.expire_time < datetime.utcnow():
            raise ValueError("租户已过期")

        # 更新用户的最后登录租户
        user.last_login_tenant_id = tenant_id
        await db.commit()

        # 获取用户角色和权限
        roles = await self._get_user_roles(db, user.id, tenant_id, is_super_admin)
        role_names = await self._get_user_role_names(db, user.id, tenant_id, is_super_admin)
        permissions = await self._get_user_permissions(db, user.id, tenant_id, is_super_admin)

        # 检查非超级管理员是否有有效角色
        if not is_super_admin and len(roles) == 0:
            raise ValueError("在该租户下无有效角色")

        # 生成新Token
        access_token = create_access_token(
            subject=user.id,
            tenant_id=tenant_id,
            roles=roles,
            permissions=permissions,
        )
        refresh_token = create_refresh_token(
            subject=user.id,
            tenant_id=tenant_id,
        )

        # 获取用户所属的所有租户列表
        tenants = await self._get_user_tenants(db, user.id)

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "expires_in": settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "user": UserInfo(
                id=user.id,
                username=user.username,
                real_name=user.real_name,
                tenant_id=tenant_id,
                tenant_name=tenant.name,
                roles=roles,
                role_names=role_names,
                permissions=permissions,
                force_change_password=user.force_change_password,
                tenants=tenants,
            ),
        }

    async def logout(
        self,
        db: AsyncSession,
        user: User,
        jti: str,
    ) -> None:
        """用户登出，将Token加入黑名单"""
        expire_seconds = settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60
        await add_token_to_blacklist(user.id, jti, expire_seconds)

    async def refresh_token(
        self,
        db: AsyncSession,
        refresh_token: str,
    ) -> dict:
        """
        刷新Token

        Args:
            db: 数据库会话
            refresh_token: 刷新令牌

        Returns:
            新的访问令牌
        """
        # 解码Token
        from app.core.security import decode_token
        payload = decode_token(refresh_token)

        if payload is None:
            raise ValueError("Token无效")

        if payload.get("type") != "refresh":
            raise ValueError("Token类型错误")

        user_id = payload.get("sub")
        tenant_id = payload.get("tenant_id")

        # 查询用户
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        if user.status == 0:
            raise ValueError("用户已禁用")

        # 检查是否是超级管理员
        is_super_admin = await self._check_is_super_admin(db, user.id)

        # 使用 token 中的 tenant_id（超级管理员为 None）
        login_tenant_id = None if is_super_admin else tenant_id

        # 获取用户角色和权限
        roles = await self._get_user_roles(db, user.id, login_tenant_id, is_super_admin)
        permissions = await self._get_user_permissions(db, user.id, login_tenant_id, is_super_admin)

        new_access_token = create_access_token(
            subject=user.id,
            tenant_id=login_tenant_id,
            roles=roles,
            permissions=permissions,
        )

        return {
            "access_token": new_access_token,
            "expires_in": settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        }

    async def change_password(
        self,
        db: AsyncSession,
        user: User,
        old_password: str,
        new_password: str,
    ) -> None:
        """修改密码"""
        # 验证原密码
        if not verify_password(old_password, user.password):
            raise ValueError("原密码错误")

        # 验证新密码强度
        if not validate_password_strength(new_password):
            raise ValueError("密码不符合规则")

        # 更新密码
        user.password = get_password_hash(new_password)
        # 首次登录修改密码后，清除强制修改标记
        user.force_change_password = False
        await db.commit()

    async def force_change_password(
        self,
        db: AsyncSession,
        user: User,
        new_password: str,
    ) -> None:
        """强制修改密码（首次登录或重置密码后，不需要验证旧密码）"""
        # 验证新密码强度
        if not validate_password_strength(new_password):
            raise ValueError("密码不符合规则")

        # 更新密码
        user.password = get_password_hash(new_password)
        user.force_change_password = False
        user.login_fail_count = 0
        user.lock_until = None
        await db.commit()

    async def reset_password(
        self,
        db: AsyncSession,
        user: User,
        new_password: str,
    ) -> None:
        """重置密码（管理员操作）"""
        # 验证新密码强度
        if not validate_password_strength(new_password):
            raise ValueError("密码不符合规则")

        # 更新密码，设置强制修改密码标记
        user.password = get_password_hash(new_password)
        user.force_change_password = True
        user.login_fail_count = 0
        user.lock_until = None
        await db.commit()

        # 将用户Token加入黑名单
        expire_seconds = settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60
        await add_token_to_blacklist(user.id, "", expire_seconds)


# 创建服务实例
auth_service = AuthService()