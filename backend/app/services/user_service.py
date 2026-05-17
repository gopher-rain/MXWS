"""
用户服务

提供用户CRUD业务逻辑
支持多租户：一个用户可以属于多个租户，每个租户可以有不同角色
"""

from datetime import datetime
from typing import Optional, List
import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func, delete
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.security import get_password_hash, validate_password_strength, verify_password
from app.core.redis import add_token_to_blacklist
from app.models.user import User
from app.models.user_role import UserRole
from app.models.user_tenant import UserTenant
from app.models.tenant import Tenant
from app.models.role import Role
from app.schemas.user import (
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    UserRoleAssign, UserTenantInfo, TenantUsersForAssign,
)
from app.schemas.common import PageData


class UserService:
    """用户服务类"""

    # 默认初始密码
    DEFAULT_PASSWORD = "123456"

    async def create_user(
        self,
        db: AsyncSession,
        data: UserCreate,
        created_by: str,
    ) -> UserResponse:
        """创建用户，支持分配到多个租户"""
        # 检查用户名唯一（全局）
        username_result = await db.execute(
            select(User).where(and_(User.username == data.username, User.is_deleted == False))
        )
        if username_result.scalar_one_or_none():
            raise ValueError("用户名已存在")

        # 检查用户编号唯一（全局）
        if data.user_no:
            user_no_result = await db.execute(
                select(User).where(and_(User.user_no == data.user_no, User.is_deleted == False))
            )
            if user_no_result.scalar_one_or_none():
                raise ValueError("用户编号已存在")

        # 检查邮箱唯一（全局）
        if data.email:
            email_result = await db.execute(
                select(User).where(and_(User.email == data.email, User.is_deleted == False))
            )
            if email_result.scalar_one_or_none():
                raise ValueError("邮箱已存在")

        # 检查手机号唯一（全局）
        if data.phone:
            phone_result = await db.execute(
                select(User).where(and_(User.phone == data.phone, User.is_deleted == False))
            )
            if phone_result.scalar_one_or_none():
                raise ValueError("手机号已存在")

        # 验证所有租户（如果有）
        if data.tenant_ids:
            for tenant_id in data.tenant_ids:
                tenant_result = await db.execute(
                    select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
                )
                tenant = tenant_result.scalar_one_or_none()
                if tenant is None:
                    raise ValueError(f"租户 {tenant_id} 不存在")
                if tenant.status == 0:
                    raise ValueError(f"租户 {tenant.name} 已禁用")

        # 创建用户（不绑定特定租户）
        user_id = str(uuid.uuid4())
        user = User(
            id=user_id,
            tenant_id=None,  # 多租户用户不绑定单一租户
            username=data.username,
            user_no=data.user_no,
            password=get_password_hash(self.DEFAULT_PASSWORD),
            real_name=data.real_name,
            email=data.email,
            phone=data.phone,
            status=1,
            force_change_password=True,
            created_by=created_by,
        )
        db.add(user)
        await db.flush()

        # 分配租户（如果有）
        if data.tenant_ids:
            for tenant_id in data.tenant_ids:
                user_tenant = UserTenant(
                    id=str(uuid.uuid4()),
                    user_id=user_id,
                    tenant_id=tenant_id,
                    status=1,
                )
                db.add(user_tenant)

        # 分配角色（如果有）
        if data.role_ids:
            for role_id in data.role_ids:
                role_result = await db.execute(
                    select(Role).where(and_(Role.id == role_id, Role.is_deleted == False))
                )
                role = role_result.scalar_one_or_none()
                if role:
                    # 角色分配到第一个租户（或用户指定的租户）
                    target_tenant_id = data.tenant_ids[0] if data.tenant_ids else role.tenant_id
                    if target_tenant_id:
                        user_role = UserRole(
                            id=str(uuid.uuid4()),
                            user_id=user_id,
                            role_id=role_id,
                            tenant_id=target_tenant_id,
                        )
                        db.add(user_role)

        await db.commit()
        await db.refresh(user)

        return await self.get_user(db, user_id)

    async def get_user(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> UserResponse:
        """获取用户详情（包含所有租户和角色信息）"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        # 获取用户所属的所有租户及每个租户的角色
        tenant_infos = await self._get_user_tenant_infos(db, user_id)

        return UserResponse(
            id=user.id,
            username=user.username,
            user_no=user.user_no,
            real_name=user.real_name,
            email=user.email,
            phone=user.phone,
            avatar=user.avatar,
            status=user.status,
            tenants=tenant_infos,
            last_login_at=user.last_login_at,
            created_at=user.created_at,
        )

    async def get_user_by_id(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> User | None:
        """根据ID获取用户对象"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        return result.scalar_one_or_none()

    async def _get_user_tenant_infos(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> List[UserTenantInfo]:
        """获取用户的租户和角色信息（每个租户可能有多个角色，取第一个）"""
        # 获取用户租户关联
        user_tenants_result = await db.execute(
            select(UserTenant, Tenant).join(Tenant, UserTenant.tenant_id == Tenant.id).where(
                and_(UserTenant.user_id == user_id, Tenant.is_deleted == False)
            )
        )
        user_tenants = user_tenants_result.all()

        tenant_infos = []
        for user_tenant, tenant in user_tenants:
            # 获取用户在该租户的角色（仅启用角色）
            roles_result = await db.execute(
                select(Role).join(UserRole, Role.id == UserRole.role_id).where(
                    and_(
                        UserRole.user_id == user_id,
                        UserRole.tenant_id == tenant.id,
                        Role.is_deleted == False,
                        Role.status == 1,  # 仅启用角色
                    )
                )
            )
            roles = roles_result.scalars().all()
            # 如果有多个角色，取第一个（或合并为逗号分隔）
            role_code = roles[0].code if roles else None
            role_name = roles[0].name if roles else None

            tenant_infos.append(UserTenantInfo(
                tenant_id=tenant.id,
                tenant_name=tenant.name,
                role=role_code,
                role_name=role_name,
            ))

        return tenant_infos

    async def _get_users_tenant_infos_batch(
        self,
        db: AsyncSession,
        user_ids: List[str],
    ) -> dict[str, List[UserTenantInfo]]:
        """批量获取多个用户的租户和角色信息（避免N+1查询）"""
        if not user_ids:
            return {}

        # 批量查询所有用户的租户关联
        user_tenants_result = await db.execute(
            select(UserTenant, Tenant)
            .join(Tenant, UserTenant.tenant_id == Tenant.id)
            .where(
                and_(
                    UserTenant.user_id.in_(user_ids),
                    Tenant.is_deleted == False,
                )
            )
        )
        user_tenants_data = user_tenants_result.all()

        # 构建 user_id -> [(user_tenant, tenant)] 映射
        user_tenant_map: dict[str, list] = {}
        tenant_ids = set()
        for user_tenant, tenant in user_tenants_data:
            if user_tenant.user_id not in user_tenant_map:
                user_tenant_map[user_tenant.user_id] = []
            user_tenant_map[user_tenant.user_id].append((user_tenant, tenant))
            tenant_ids.add(tenant.id)

        # 批量查询所有用户的角色关联
        user_roles_result = await db.execute(
            select(UserRole, Role)
            .join(Role, UserRole.role_id == Role.id)
            .where(
                and_(
                    UserRole.user_id.in_(user_ids),
                    Role.is_deleted == False,
                    Role.status == 1,
                )
            )
        )
        user_roles_data = user_roles_result.all()

        # 构建 (user_id, tenant_id) -> [Role] 映射
        user_role_map: dict[tuple[str, str], list[Role]] = {}
        for user_role, role in user_roles_data:
            key = (user_role.user_id, user_role.tenant_id)
            if key not in user_role_map:
                user_role_map[key] = []
            user_role_map[key].append(role)

        # 组装每个用户的租户信息
        result: dict[str, List[UserTenantInfo]] = {}
        for user_id in user_ids:
            tenant_infos = []
            for user_tenant, tenant in user_tenant_map.get(user_id, []):
                # 获取用户在该租户的角色
                roles = user_role_map.get((user_id, tenant.id), [])
                role_code = roles[0].code if roles else None
                role_name = roles[0].name if roles else None

                tenant_infos.append(UserTenantInfo(
                    tenant_id=tenant.id,
                    tenant_name=tenant.name,
                    role=role_code,
                    role_name=role_name,
                ))
            result[user_id] = tenant_infos

        return result

    async def list_users(
        self,
        db: AsyncSession,
        tenant_id: Optional[str] = None,
        page: int = 1,
        page_size: int = 10,
        keyword: Optional[str] = None,
        status: Optional[int] = None,
    ) -> PageData[UserListResponse]:
        """查询用户列表

        超级管理员(tenant_id=None)可查看所有用户
        租户管理员只能查看本租户用户
        """
        # 构建查询条件
        conditions = [User.is_deleted == False]

        # 如果指定了租户ID，通过UserTenant关联筛选
        if tenant_id is not None:
            # 查询该租户下的用户ID列表
            user_ids_result = await db.execute(
                select(UserTenant.user_id).where(UserTenant.tenant_id == tenant_id)
            )
            user_ids = [row[0] for row in user_ids_result.all()]
            if user_ids:
                conditions.append(User.id.in_(user_ids))
            else:
                # 该租户没有用户，返回空结果
                return PageData(
                    items=[],
                    page=page,
                    page_size=page_size,
                    total=0,
                    total_pages=0,
                )

        if keyword:
            # 用户名和真实姓名是OR关系
            conditions.append(or_(User.username.ilike(f"%{keyword}%"), User.real_name.ilike(f"%{keyword}%")))
        if status is not None:
            conditions.append(User.status == status)

        # 查询总数
        count_result = await db.execute(
            select(func.count(User.id)).where(and_(*conditions))
        )
        total = count_result.scalar() or 0

        # 分页查询
        result = await db.execute(
            select(User)
            .where(and_(*conditions))
            .order_by(User.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        users = result.scalars().all()

        # 批量获取所有用户的租户信息（避免N+1查询）
        user_ids_list = [user.id for user in users]
        tenant_infos_map = await self._get_users_tenant_infos_batch(db, user_ids_list)

        # 构建响应列表
        items = []
        for user in users:
            tenant_infos = tenant_infos_map.get(user.id, [])
            items.append(UserListResponse(
                id=user.id,
                username=user.username,
                user_no=user.user_no,
                real_name=user.real_name,
                email=user.email,
                phone=user.phone,
                status=user.status,
                tenants=tenant_infos,
                last_login_at=user.last_login_at,
                created_at=user.created_at,
            ))

        total_pages = (total + page_size - 1) // page_size

        return PageData(
            items=items,
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
        )

    async def list_for_tenant_assign(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> TenantUsersForAssign:
        """获取租户用户分配穿梭框数据

        返回两类用户列表：
        - available: 不在当前租户的用户（可添加）
        - assigned: 已在当前租户的用户（已分配）

        同时过滤掉 admin 用户
        """

        # 查询 admin 用户ID（需要排除）
        admin_result = await db.execute(
            select(User.id).where(and_(User.username == "admin", User.is_deleted == False))
        )
        admin_user_id = admin_result.scalar_one_or_none()

        # 查询该租户下已有的用户ID
        existing_user_ids_result = await db.execute(
            select(UserTenant.user_id).where(UserTenant.tenant_id == tenant_id)
        )
        existing_user_ids = [row[0] for row in existing_user_ids_result.all()]

        # 构建用户转换函数
        async def convert_user(user: User) -> UserListResponse:
            tenant_infos = await self._get_user_tenant_infos(db, user.id)
            return UserListResponse(
                id=user.id,
                username=user.username,
                user_no=user.user_no,
                real_name=user.real_name,
                email=user.email,
                phone=user.phone,
                status=user.status,
                tenants=tenant_infos,
                last_login_at=user.last_login_at,
                created_at=user.created_at,
            )

        # 查询已分配的用户（在当前租户，排除 admin）
        assigned_items = []
        if existing_user_ids:
            # 过滤掉 admin
            filtered_existing = [uid for uid in existing_user_ids if uid != admin_user_id]
            if filtered_existing:
                result = await db.execute(
                    select(User)
                    .where(and_(User.id.in_(filtered_existing), User.is_deleted == False))
                    .order_by(User.real_name)
                )
                assigned_users = result.scalars().all()
                for user in assigned_users:
                    assigned_items.append(await convert_user(user))

        # 查询可添加的用户（不在当前租户，排除 admin）
        available_items = []
        conditions = [
            User.is_deleted == False,
            User.status == 1,  # 只查询启用的用户
        ]
        # 排除已在租户的用户
        if existing_user_ids:
            conditions.append(User.id.not_in(existing_user_ids))
        # 排除 admin 用户
        if admin_user_id:
            conditions.append(User.id != admin_user_id)

        result = await db.execute(
            select(User)
            .where(and_(*conditions))
            .order_by(User.real_name)
            .limit(100)
        )
        available_users = result.scalars().all()
        for user in available_users:
            available_items.append(await convert_user(user))

        return TenantUsersForAssign(
            available=available_items,
            assigned=assigned_items,
        )

    async def assign_tenants(
        self,
        db: AsyncSession,
        user_id: str,
        tenant_ids: list[str],
    ) -> None:
        """为用户分配租户"""
        # 检查用户是否存在
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        # 验证所有租户
        for tenant_id in tenant_ids:
            tenant_result = await db.execute(
                select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
            )
            tenant = tenant_result.scalar_one_or_none()
            if tenant is None:
                raise ValueError(f"租户 {tenant_id} 不存在")
            if tenant.status == 0:
                raise ValueError(f"租户 {tenant.name} 已禁用")

        # 删除该用户所有现有租户关联
        await db.execute(
            delete(UserTenant).where(UserTenant.user_id == user_id)
        )
        await db.flush()

        # 插入新的租户关联
        for tenant_id in tenant_ids:
            user_tenant = UserTenant(
                id=str(uuid.uuid4()),
                user_id=user_id,
                tenant_id=tenant_id,
                status=1,
            )
            db.add(user_tenant)

        await db.commit()

    async def update_user(
        self,
        db: AsyncSession,
        user_id: str,
        data: UserUpdate,
    ) -> UserResponse:
        """更新用户"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        # 检查用户名唯一（全局，如果修改用户名）
        if data.username and data.username != user.username:
            username_result = await db.execute(
                select(User).where(
                    and_(
                        User.username == data.username,
                        User.id != user_id,
                        User.is_deleted == False,
                    )
                )
            )
            if username_result.scalar_one_or_none():
                raise ValueError("用户名已存在")

        # 检查用户编号唯一（全局，如果修改用户编号）
        if data.user_no and data.user_no != user.user_no:
            user_no_result = await db.execute(
                select(User).where(
                    and_(
                        User.user_no == data.user_no,
                        User.id != user_id,
                        User.is_deleted == False,
                    )
                )
            )
            if user_no_result.scalar_one_or_none():
                raise ValueError("用户编号已存在")

        # 检查邮箱唯一（全局，如果修改邮箱）
        if data.email and data.email != user.email:
            email_result = await db.execute(
                select(User).where(
                    and_(
                        User.email == data.email,
                        User.id != user_id,
                        User.is_deleted == False,
                    )
                )
            )
            if email_result.scalar_one_or_none():
                raise ValueError("邮箱已存在")

        # 检查手机号唯一（全局，如果修改手机号）
        if data.phone and data.phone != user.phone:
            phone_result = await db.execute(
                select(User).where(
                    and_(
                        User.phone == data.phone,
                        User.id != user_id,
                        User.is_deleted == False,
                    )
                )
            )
            if phone_result.scalar_one_or_none():
                raise ValueError("手机号已存在")

        # 更新字段
        if data.username:
            user.username = data.username
        if data.user_no:
            user.user_no = data.user_no
        if data.real_name:
            user.real_name = data.real_name
        if data.email:
            user.email = data.email
        if data.phone:
            user.phone = data.phone

        await db.commit()
        await db.refresh(user)

        return await self.get_user(db, user_id)

    async def enable_user(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> None:
        """启用用户"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        user.status = 1
        user.login_fail_count = 0
        user.lock_until = None
        await db.commit()

    async def disable_user(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> None:
        """禁用用户"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        user.status = 0
        await db.commit()

        # 将用户Token加入黑名单
        expire_seconds = settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60
        await add_token_to_blacklist(user_id, "", expire_seconds)

    async def delete_user(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> None:
        """删除用户（软删除）"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        user.is_deleted = True
        await db.commit()

    async def assign_roles(
        self,
        db: AsyncSession,
        user_id: str,
        tenant_id: str,
        role_id: Optional[str],
    ) -> None:
        """为用户在指定租户分配角色（单个角色）

        如果用户不属于该租户，会自动添加用户到租户
        """
        # 检查用户是否存在
        user_result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = user_result.scalar_one_or_none()
        if user is None:
            raise ValueError("用户不存在")

        # 检查租户是否存在且启用
        tenant_result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = tenant_result.scalar_one_or_none()
        if tenant is None:
            raise ValueError("租户不存在")
        if tenant.status == 0:
            raise ValueError("租户已禁用")

        # 检查用户是否属于该租户，如果不属于则自动添加
        user_tenant_result = await db.execute(
            select(UserTenant).where(
                and_(UserTenant.user_id == user_id, UserTenant.tenant_id == tenant_id)
            )
        )
        user_tenant = user_tenant_result.scalar_one_or_none()

        if user_tenant is None:
            # 自动添加用户到租户
            user_tenant = UserTenant(
                id=str(uuid.uuid4()),
                user_id=user_id,
                tenant_id=tenant_id,
                status=1,
            )
            db.add(user_tenant)
            await db.flush()

        # 删除用户在该租户的现有角色
        await db.execute(
            delete(UserRole).where(
                and_(UserRole.user_id == user_id, UserRole.tenant_id == tenant_id)
            )
        )
        await db.flush()

        # 添加新角色（如果指定了角色）
        if role_id:
            role_result = await db.execute(
                select(Role).where(and_(Role.id == role_id, Role.is_deleted == False))
            )
            role = role_result.scalar_one_or_none()
            if role and (role.tenant_id == tenant_id or role.tenant_id is None):
                user_role = UserRole(
                    id=str(uuid.uuid4()),
                    user_id=user_id,
                    role_id=role_id,
                    tenant_id=tenant_id,
                )
                db.add(user_role)

        await db.commit()

    async def remove_from_tenant(
        self,
        db: AsyncSession,
        user_ids: List[str],
        tenant_id: str,
    ) -> None:
        """从租户移除用户

        同时移除用户在该租户下的角色关联
        """
        # 验证租户存在
        tenant_result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = tenant_result.scalar_one_or_none()
        if tenant is None:
            raise ValueError("租户不存在")

        for user_id in user_ids:
            # 验证用户存在
            user_result = await db.execute(
                select(User).where(and_(User.id == user_id, User.is_deleted == False))
            )
            user = user_result.scalar_one_or_none()
            if user is None:
                raise ValueError(f"用户 {user_id} 不存在")

            # 检查用户是否属于该租户
            user_tenant_result = await db.execute(
                select(UserTenant).where(
                    and_(UserTenant.user_id == user_id, UserTenant.tenant_id == tenant_id)
                )
            )
            user_tenant = user_tenant_result.scalar_one_or_none()

            if user_tenant is None:
                continue  # 用户不在该租户，跳过

            # 删除用户在该租户的角色
            await db.execute(
                delete(UserRole).where(
                    and_(UserRole.user_id == user_id, UserRole.tenant_id == tenant_id)
                )
            )

            # 删除用户租户关联
            await db.execute(
                delete(UserTenant).where(
                    and_(UserTenant.user_id == user_id, UserTenant.tenant_id == tenant_id)
                )
            )

        await db.commit()

    async def get_user_tenants(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> List[UserTenantInfo]:
        """获取用户的所有租户及角色"""
        return await self._get_user_tenant_infos(db, user_id)

    async def get_user_roles(
        self,
        db: AsyncSession,
        user_id: str,
        tenant_id: str,
    ) -> list[Role]:
        """获取用户在指定租户的角色列表"""
        # 检查用户是否属于该租户
        user_tenant_result = await db.execute(
            select(UserTenant).where(
                and_(UserTenant.user_id == user_id, UserTenant.tenant_id == tenant_id)
            )
        )
        user_tenant = user_tenant_result.scalar_one_or_none()

        if user_tenant is None:
            raise ValueError("用户不属于该租户")

        # 获取角色
        result = await db.execute(
            select(Role).join(UserRole, Role.id == UserRole.role_id).where(
                and_(UserRole.user_id == user_id, UserRole.tenant_id == tenant_id, Role.is_deleted == False)
            )
        )
        return list(result.scalars().all())

    async def reset_password(
        self,
        db: AsyncSession,
        user_id: str,
    ) -> str:
        """重置用户密码为默认密码"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        # 重置为默认密码，并强制下次登录修改
        user.password = get_password_hash(self.DEFAULT_PASSWORD)
        user.force_change_password = True
        user.login_fail_count = 0
        user.lock_until = None
        await db.commit()

        return self.DEFAULT_PASSWORD

    async def change_password(
        self,
        db: AsyncSession,
        user_id: str,
        old_password: str,
        new_password: str,
    ) -> None:
        """修改用户密码（需要验证旧密码）"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        # 验证旧密码
        if not verify_password(old_password, user.password):
            raise ValueError("当前密码不正确")

        # 验证新密码强度
        validate_password_strength(new_password)

        # 更新密码
        user.password = get_password_hash(new_password)
        user.force_change_password = False
        user.login_fail_count = 0
        user.lock_until = None
        await db.commit()

    async def set_password(
        self,
        db: AsyncSession,
        user_id: str,
        new_password: str,
    ) -> None:
        """设置用户密码（不需要旧密码）"""
        result = await db.execute(
            select(User).where(and_(User.id == user_id, User.is_deleted == False))
        )
        user = result.scalar_one_or_none()

        if user is None:
            raise ValueError("用户不存在")

        # 验证新密码强度
        validate_password_strength(new_password)

        # 更新密码
        user.password = get_password_hash(new_password)
        user.force_change_password = False
        user.login_fail_count = 0
        user.lock_until = None
        await db.commit()


# 创建服务实例
user_service = UserService()