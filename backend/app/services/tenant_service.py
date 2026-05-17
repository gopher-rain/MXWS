"""
租户服务

提供租户CRUD业务逻辑
"""

from datetime import datetime
from typing import Optional
import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func

from app.core.config import settings
from app.core.security import get_password_hash, validate_password_strength
from app.core.redis import add_tenant_tokens_to_blacklist, clear_tenant_tokens_from_blacklist
from app.models.tenant import Tenant
from app.models.user import User
from app.models.user_tenant import UserTenant
from app.models.role import Role
from app.models.role_permission import RolePermission
from app.models.permission import Permission
from app.schemas.tenant import TenantCreate, TenantUpdate, TenantResponse, TenantListResponse
from app.schemas.common import PageData


class TenantService:
    """租户服务类"""

    async def create_tenant(
        self,
        db: AsyncSession,
        data: TenantCreate,
        created_by: str,
    ) -> TenantResponse:
        """创建租户

        超级管理员只需提供租户名称和描述，
        系统自动生成租户编码和内置角色。
        """
        from app.utils.tenant_generator import generate_tenant_code

        # 检查租户名称唯一
        result = await db.execute(
            select(Tenant).where(and_(Tenant.name == data.name, Tenant.is_deleted == False))
        )
        if result.scalar_one_or_none():
            raise ValueError("租户名称已存在")

        # 自动生成或使用提供的租户编码
        tenant_code = data.code
        if not tenant_code:
            tenant_code = await generate_tenant_code(db, data.name)

        # 检查租户编码唯一
        result = await db.execute(
            select(Tenant).where(and_(Tenant.code == tenant_code, Tenant.is_deleted == False))
        )
        if result.scalar_one_or_none():
            raise ValueError("租户编码已存在")

        # 创建租户
        tenant_id = str(uuid.uuid4())
        tenant = Tenant(
            id=tenant_id,
            name=data.name,
            code=tenant_code,
            description=data.description,
            max_users=data.max_users or 100,
            expire_time=data.expire_time,
            created_by=created_by,
        )
        db.add(tenant)
        await db.flush()  # 先 flush 确保 Tenant 已插入

        # 创建普通用户角色（不再创建单独的 TENANT_ADMIN，使用系统预置的）
        user_role_id = str(uuid.uuid4())
        user_role = Role(
            id=user_role_id,
            tenant_id=tenant_id,
            name="普通用户",
            code="TENANT_USER",
            description="租户普通用户角色",
            is_system=False,
        )
        db.add(user_role)
        await db.flush()  # 先 flush 确保 Role 已插入

        # 为普通用户分配查看权限
        view_perm_codes = ["tenant:info:view", "user:list:view", "role:list:view"]
        result = await db.execute(
            select(Permission).where(Permission.code.in_(view_perm_codes))
        )
        view_permissions = result.scalars().all()

        for perm in view_permissions:
            role_perm = RolePermission(
                id=str(uuid.uuid4()),
                role_id=user_role_id,
                permission_id=perm.id,
            )
            db.add(role_perm)

        await db.commit()
        await db.refresh(tenant)

        return TenantResponse(
            id=tenant.id,
            name=tenant.name,
            code=tenant.code,
            description=tenant.description,
            status=tenant.status,
            max_users=tenant.max_users,
            current_users=0,
            expire_time=tenant.expire_time,
            created_at=tenant.created_at,
        )

    async def get_tenant(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> TenantResponse:
        """获取租户详情"""
        result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = result.scalar_one_or_none()

        if tenant is None:
            raise ValueError("租户不存在")

        # 统计当前用户数
        user_count_result = await db.execute(
            select(func.count(User.id)).where(
                and_(User.tenant_id == tenant_id, User.is_deleted == False)
            )
        )
        current_users = user_count_result.scalar() or 0

        return TenantResponse(
            id=tenant.id,
            name=tenant.name,
            code=tenant.code,
            description=tenant.description,
            status=tenant.status,
            max_users=tenant.max_users,
            current_users=current_users,
            expire_time=tenant.expire_time,
            created_at=tenant.created_at,
        )

    async def list_tenants(
        self,
        db: AsyncSession,
        page: int = 1,
        page_size: int = 10,
        name: Optional[str] = None,
        code: Optional[str] = None,
        status: Optional[int] = None,
    ) -> PageData[TenantListResponse]:
        """查询租户列表"""
        # 构建查询条件
        conditions = [Tenant.is_deleted == False]
        if name:
            # 名称和编码是OR关系
            conditions.append(or_(Tenant.name.ilike(f"%{name}%"), Tenant.code.ilike(f"%{name}%")))
        if status is not None:
            conditions.append(Tenant.status == status)

        # 查询总数
        count_result = await db.execute(
            select(func.count(Tenant.id)).where(and_(*conditions))
        )
        total = count_result.scalar() or 0

        # 分页查询
        result = await db.execute(
            select(Tenant)
            .where(and_(*conditions))
            .order_by(Tenant.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        tenants = result.scalars().all()

        # 批量查询所有租户的用户数（避免N+1查询）
        tenant_ids = [t.id for t in tenants]
        user_count_result = await db.execute(
            select(User.tenant_id, func.count(User.id))
            .where(and_(User.tenant_id.in_(tenant_ids), User.is_deleted == False))
            .group_by(User.tenant_id)
        )
        user_counts = {row[0]: row[1] for row in user_count_result.all()}

        # 构建响应列表
        items = []
        for tenant in tenants:
            current_users = user_counts.get(tenant.id, 0)
            items.append(TenantListResponse(
                id=tenant.id,
                name=tenant.name,
                code=tenant.code,
                description=tenant.description,
                status=tenant.status,
                max_users=tenant.max_users,
                current_users=current_users,
                created_at=tenant.created_at,
            ))

        total_pages = (total + page_size - 1) // page_size

        return PageData(
            items=items,
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
        )

    async def update_tenant(
        self,
        db: AsyncSession,
        tenant_id: str,
        data: TenantUpdate,
    ) -> TenantResponse:
        """更新租户"""
        result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = result.scalar_one_or_none()

        if tenant is None:
            raise ValueError("租户不存在")

        # 检查名称唯一（如果修改名称）
        if data.name and data.name != tenant.name:
            name_result = await db.execute(
                select(Tenant).where(
                    and_(Tenant.name == data.name, Tenant.id != tenant_id, Tenant.is_deleted == False)
                )
            )
            if name_result.scalar_one_or_none():
                raise ValueError("租户名称已存在")

        # 更新字段
        if data.name:
            tenant.name = data.name
        if data.description is not None:
            tenant.description = data.description
        if data.max_users is not None:
            tenant.max_users = data.max_users
        if data.expire_time is not None:
            tenant.expire_time = data.expire_time

        await db.commit()
        await db.refresh(tenant)

        return await self.get_tenant(db, tenant_id)

    async def enable_tenant(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> None:
        """启用租户"""
        result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = result.scalar_one_or_none()

        if tenant is None:
            raise ValueError("租户不存在")

        tenant.status = 1
        await db.commit()

        # 清除租户黑名单
        await clear_tenant_tokens_from_blacklist(tenant_id)

    async def disable_tenant(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> None:
        """禁用租户"""
        result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = result.scalar_one_or_none()

        if tenant is None:
            raise ValueError("租户不存在")

        tenant.status = 0
        await db.commit()

        # 将租户所有Token加入黑名单
        expire_seconds = settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES * 60
        await add_tenant_tokens_to_blacklist(tenant_id, expire_seconds)

    async def delete_tenant(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> None:
        """删除租户（软删除）"""
        result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = result.scalar_one_or_none()

        if tenant is None:
            raise ValueError("租户不存在")

        tenant.is_deleted = True
        await db.commit()

    async def get_tenant_admin(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> User:
        """获取租户管理员（单个，用于兼容旧接口）"""
        admins = await self.get_tenant_admins(db, tenant_id)
        if not admins:
            raise ValueError("租户管理员不存在")
        return admins[0]

    async def get_tenant_admins(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> list[User]:
        """获取租户管理员列表"""
        from app.models.user_role import UserRole

        # 查找租户管理员角色（系统预置角色，tenant_id 为 NULL）
        result = await db.execute(
            select(Role).where(
                and_(Role.code == "TENANT_ADMIN", Role.is_system == True, Role.is_deleted == False)
            )
        )
        admin_role = result.scalar_one_or_none()

        if admin_role is None:
            return []

        # 查找拥有该角色的用户（在该租户下）
        result = await db.execute(
            select(User)
            .join(UserRole, User.id == UserRole.user_id)
            .where(
                and_(
                    UserRole.role_id == admin_role.id,
                    UserRole.tenant_id == tenant_id,
                    User.is_deleted == False,
                )
            )
        )
        return list(result.scalars().all())

    async def update_tenant_config(
        self,
        db: AsyncSession,
        tenant_id: str,
        data: "TenantConfigUpdate",
    ) -> Tenant:
        """更新租户配置"""
        from app.schemas.tenant import TenantConfigUpdate
        from app.models.user_role import UserRole

        result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = result.scalar_one_or_none()

        if tenant is None:
            raise ValueError("租户不存在")

        # 更新租户配额（固定为100000）
        tenant.max_users = 100000

        # 批量更换管理员
        if data.admin_ids:
            # 验证所有新管理员都属于该租户（通过 UserTenant 关联表）
            for admin_id in data.admin_ids:
                result = await db.execute(
                    select(UserTenant).where(
                        and_(UserTenant.user_id == admin_id, UserTenant.tenant_id == tenant_id)
                    )
                )
                user_tenant = result.scalar_one_or_none()
                if user_tenant is None:
                    raise ValueError(f"用户 {admin_id} 不存在或不属于该租户")

                # 验证用户本身存在且未删除
                result = await db.execute(
                    select(User).where(and_(User.id == admin_id, User.is_deleted == False))
                )
                user = result.scalar_one_or_none()
                if user is None:
                    raise ValueError(f"用户 {admin_id} 不存在")

            # 获取租户管理员角色（系统预置角色，tenant_id 为 NULL）
            result = await db.execute(
                select(Role).where(
                    and_(Role.code == "TENANT_ADMIN", Role.is_system == True, Role.is_deleted == False)
                )
            )
            admin_role = result.scalar_one_or_none()
            if admin_role is None:
                raise ValueError("租户管理员角色不存在")

            # 1. 删除该租户下所有用户的 TENANT_ADMIN 角色（移除旧管理员）
            await db.execute(
                UserRole.__table__.delete().where(
                    and_(
                        UserRole.role_id == admin_role.id,
                        UserRole.tenant_id == tenant_id,
                    )
                )
            )

            # 2. 删除所有新管理员在该租户下的现有角色（唯一约束）
            await db.execute(
                UserRole.__table__.delete().where(
                    and_(
                        UserRole.user_id.in_(data.admin_ids),
                        UserRole.tenant_id == tenant_id,
                    )
                )
            )

            # 3. 为所有新管理员添加 TENANT_ADMIN 角色
            for admin_id in data.admin_ids:
                user_role_assoc = UserRole(
                    id=str(uuid.uuid4()),
                    user_id=admin_id,
                    role_id=admin_role.id,
                    tenant_id=tenant_id,
                )
                db.add(user_role_assoc)

        await db.commit()
        await db.refresh(tenant)
        return tenant

    async def get_tenant_users(
        self,
        db: AsyncSession,
        tenant_id: str,
    ) -> list[User]:
        """获取租户下的用户列表"""
        result = await db.execute(
            select(User)
            .join(UserTenant, User.id == UserTenant.user_id)
            .where(
                and_(
                    UserTenant.tenant_id == tenant_id,
                    UserTenant.status == 1,
                    User.is_deleted == False,
                )
            )
        )
        return list(result.scalars().all())

    async def update_tenant_users(
        self,
        db: AsyncSession,
        tenant_id: str,
        user_ids: list[str],
    ) -> Tenant:
        """更新租户用户列表（添加/移除用户）"""
        from app.models.user_role import UserRole

        # 验证租户存在
        result = await db.execute(
            select(Tenant).where(and_(Tenant.id == tenant_id, Tenant.is_deleted == False))
        )
        tenant = result.scalar_one_or_none()
        if tenant is None:
            raise ValueError("租户不存在")

        # 验证所有用户存在
        for user_id in user_ids:
            result = await db.execute(
                select(User).where(and_(User.id == user_id, User.is_deleted == False))
            )
            user = result.scalar_one_or_none()
            if user is None:
                raise ValueError(f"用户 {user_id} 不存在")

        # 获取当前租户用户
        current_users_result = await db.execute(
            select(UserTenant.user_id).where(
                and_(UserTenant.tenant_id == tenant_id, UserTenant.status == 1)
            )
        )
        current_user_ids = [row[0] for row in current_users_result.all()]

        # 要移除的用户
        users_to_remove = [uid for uid in current_user_ids if uid not in user_ids]
        # 要添加的用户
        users_to_add = [uid for uid in user_ids if uid not in current_user_ids]

        # 移除用户
        for user_id in users_to_remove:
            # 删除 UserTenant 关联
            await db.execute(
                UserTenant.__table__.delete().where(
                    and_(UserTenant.user_id == user_id, UserTenant.tenant_id == tenant_id)
                )
            )
            # 删除用户在该租户下的角色
            await db.execute(
                UserRole.__table__.delete().where(
                    and_(UserRole.user_id == user_id, UserRole.tenant_id == tenant_id)
                )
            )

        # 添加用户
        for user_id in users_to_add:
            user_tenant = UserTenant(
                id=str(uuid.uuid4()),
                user_id=user_id,
                tenant_id=tenant_id,
                status=1,
            )
            db.add(user_tenant)

        await db.commit()
        await db.refresh(tenant)
        return tenant


# 创建服务实例
tenant_service = TenantService()