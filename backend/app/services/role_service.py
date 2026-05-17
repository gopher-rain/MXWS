"""
角色服务

提供角色CRUD业务逻辑
"""

from typing import Optional
import uuid

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func, delete

from app.models.role import Role
from app.models.role_permission import RolePermission
from app.models.permission import Permission
from app.models.user_role import UserRole
from app.models.user import User
from app.schemas.role import RoleCreate, RoleUpdate, RoleResponse, RoleListResponse, RolePermissionAssign
from app.schemas.auth import UserInfo
from app.schemas.common import PageData


class RoleService:
    """角色服务类"""

    async def create_role(
        self,
        db: AsyncSession,
        tenant_id: str,
        data: RoleCreate,
    ) -> RoleResponse:
        """创建角色"""
        # 自动生成角色编码：ROLE + 3位序号，如 ROLE001, ROLE002
        count_result = await db.execute(
            select(func.count(Role.id)).where(
                and_(Role.tenant_id == tenant_id, Role.is_deleted == False)
            )
        )
        count = count_result.scalar() or 0
        code = f"ROLE{str(count + 1).zfill(3)}"

        # 检查编码是否已存在，如果冲突则使用时间戳
        existing = await db.execute(
            select(Role).where(
                and_(Role.tenant_id == tenant_id, Role.code == code, Role.is_deleted == False)
            )
        )
        if existing.scalar_one_or_none():
            import time
            code = f"ROLE{int(time.time() * 1000) % 100000}"

        # 创建角色
        role_id = str(uuid.uuid4())
        role = Role(
            id=role_id,
            tenant_id=tenant_id,
            name=data.name,
            code=code,
            description=data.description,
            is_system=False,
            status=1,
        )
        db.add(role)

        # 分配权限
        if data.permission_ids:
            for perm_id in data.permission_ids:
                role_perm = RolePermission(
                    id=str(uuid.uuid4()),
                    role_id=role_id,
                    permission_id=perm_id,
                )
                db.add(role_perm)

        await db.commit()
        await db.refresh(role)

        # 统计用户数
        user_count_result = await db.execute(
            select(func.count(UserRole.user_id)).where(UserRole.role_id == role_id)
        )
        user_count = user_count_result.scalar() or 0

        return RoleResponse(
            id=role.id,
            name=role.name,
            code=role.code,
            description=role.description,
            is_system=role.is_system,
            status=role.status,
            user_count=user_count,
            created_at=role.created_at,
        )

    async def get_role(
        self,
        db: AsyncSession,
        role_id: str,
        tenant_id: Optional[str] = None,
    ) -> RoleResponse:
        """获取角色详情"""
        conditions = [Role.id == role_id, Role.is_deleted == False]
        if tenant_id:
            conditions.append(Role.tenant_id == tenant_id)

        result = await db.execute(select(Role).where(and_(*conditions)))
        role = result.scalar_one_or_none()

        if role is None:
            raise ValueError("角色不存在")

        # 统计用户数
        user_count_result = await db.execute(
            select(func.count(UserRole.user_id)).where(UserRole.role_id == role_id)
        )
        user_count = user_count_result.scalar() or 0

        return RoleResponse(
            id=role.id,
            name=role.name,
            code=role.code,
            description=role.description,
            is_system=role.is_system,
            status=role.status,
            user_count=user_count,
            created_at=role.created_at,
        )

    async def list_roles(
        self,
        db: AsyncSession,
        user_info: UserInfo,
        page: int = 1,
        page_size: int = 10,
        name: Optional[str] = None,
        code: Optional[str] = None,
        status: Optional[int] = None,
    ) -> PageData[RoleListResponse]:
        """查询角色列表

        超级管理员只显示系统角色（tenant_id=NULL）
        租户用户只显示当前租户下创建的角色
        """
        conditions = [Role.is_deleted == False]

        # 根据用户身份筛选角色
        if "SUPER_ADMIN" in user_info.roles:
            # 超级管理员：只显示系统角色
            conditions.append(Role.tenant_id.is_(None))
        else:
            # 租户用户：只显示当前租户的角色
            if user_info.tenant_id:
                conditions.append(Role.tenant_id == user_info.tenant_id)
            else:
                # 没有租户上下文，返回空列表
                return PageData(
                    items=[],
                    page=page,
                    page_size=page_size,
                    total=0,
                    total_pages=0,
                )

        # 添加搜索条件
        if name:
            # 名称和编码是OR关系
            conditions.append(or_(Role.name.ilike(f"%{name}%"), Role.code.ilike(f"%{name}%")))
        if status is not None:
            conditions.append(Role.status == status)

        # 查询总数
        count_result = await db.execute(
            select(func.count(Role.id)).where(and_(*conditions))
        )
        total = count_result.scalar() or 0

        # 分页查询
        result = await db.execute(
            select(Role)
            .where(and_(*conditions))
            .order_by(Role.is_system.desc(), Role.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        roles = result.scalars().all()

        items = []
        for role in roles:
            user_count_result = await db.execute(
                select(func.count(UserRole.user_id)).where(UserRole.role_id == role.id)
            )
            user_count = user_count_result.scalar() or 0

            items.append(RoleListResponse(
                id=role.id,
                name=role.name,
                code=role.code,
                description=role.description,
                is_system=role.is_system,
                status=role.status,
                user_count=user_count,
                created_at=role.created_at,
            ))

        total_pages = (total + page_size - 1) // page_size

        return PageData(
            items=items,
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
        )

    async def list_roles_by_tenant(
        self,
        db: AsyncSession,
        tenant_id: str,
        page: int = 1,
        page_size: int = 10,
    ) -> PageData[RoleListResponse]:
        """按租户ID查询角色列表

        返回该租户的自定义角色 + 系统预置角色（TENANT_ADMIN, TENANT_USER）
        用于租户设置场景，不依赖 UserInfo
        """
        conditions = [
            Role.is_deleted == False,
            # 租户自定义角色 或 系统预置角色
            (Role.tenant_id == tenant_id) | (Role.tenant_id.is_(None)),
        ]

        # 查询总数
        count_result = await db.execute(
            select(func.count(Role.id)).where(and_(*conditions))
        )
        total = count_result.scalar() or 0

        # 分页查询
        result = await db.execute(
            select(Role)
            .where(and_(*conditions))
            .order_by(Role.is_system.desc(), Role.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        roles = result.scalars().all()

        items = []
        for role in roles:
            user_count_result = await db.execute(
                select(func.count(UserRole.user_id)).where(UserRole.role_id == role.id)
            )
            user_count = user_count_result.scalar() or 0

            items.append(RoleListResponse(
                id=role.id,
                name=role.name,
                code=role.code,
                description=role.description,
                is_system=role.is_system,
                status=role.status,
                user_count=user_count,
                created_at=role.created_at,
            ))

        total_pages = (total + page_size - 1) // page_size

        return PageData(
            items=items,
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
        )

    async def update_role(
        self,
        db: AsyncSession,
        role_id: str,
        data: RoleUpdate,
        tenant_id: Optional[str] = None,
    ) -> RoleResponse:
        """更新角色"""
        conditions = [Role.id == role_id, Role.is_deleted == False]
        if tenant_id:
            conditions.append(Role.tenant_id == tenant_id)

        result = await db.execute(select(Role).where(and_(*conditions)))
        role = result.scalar_one_or_none()

        if role is None:
            raise ValueError("角色不存在")

        # 更新字段
        if data.name:
            role.name = data.name
        if data.description:
            role.description = data.description

        await db.commit()
        await db.refresh(role)

        return await self.get_role(db, role_id, tenant_id)

    async def delete_role(
        self,
        db: AsyncSession,
        role_id: str,
        tenant_id: Optional[str] = None,
    ) -> None:
        """删除角色"""
        conditions = [Role.id == role_id, Role.is_deleted == False]
        if tenant_id:
            conditions.append(Role.tenant_id == tenant_id)

        result = await db.execute(select(Role).where(and_(*conditions)))
        role = result.scalar_one_or_none()

        if role is None:
            raise ValueError("角色不存在")

        # 检查是否有用户关联
        user_count_result = await db.execute(
            select(func.count(UserRole.user_id)).where(UserRole.role_id == role_id)
        )
        user_count = user_count_result.scalar() or 0
        if user_count > 0:
            raise ValueError("角色下存在用户，不可删除")

        role.is_deleted = True
        await db.commit()

    async def enable_role(
        self,
        db: AsyncSession,
        role_id: str,
        tenant_id: Optional[str] = None,
    ) -> None:
        """启用角色"""
        conditions = [Role.id == role_id, Role.is_deleted == False]
        if tenant_id:
            conditions.append(Role.tenant_id == tenant_id)

        result = await db.execute(select(Role).where(and_(*conditions)))
        role = result.scalar_one_or_none()

        if role is None:
            raise ValueError("角色不存在")

        role.status = 1
        await db.commit()

    async def disable_role(
        self,
        db: AsyncSession,
        role_id: str,
        tenant_id: Optional[str] = None,
    ) -> None:
        """禁用角色"""
        conditions = [Role.id == role_id, Role.is_deleted == False]
        if tenant_id:
            conditions.append(Role.tenant_id == tenant_id)

        result = await db.execute(select(Role).where(and_(*conditions)))
        role = result.scalar_one_or_none()

        if role is None:
            raise ValueError("角色不存在")

        role.status = 0
        await db.commit()

    async def assign_permissions(
        self,
        db: AsyncSession,
        role_id: str,
        data: RolePermissionAssign,
        tenant_id: Optional[str] = None,
        is_super_admin: bool = False,
    ) -> None:
        """为角色分配权限"""
        conditions = [Role.id == role_id, Role.is_deleted == False]
        if tenant_id:
            conditions.append(Role.tenant_id == tenant_id)

        result = await db.execute(select(Role).where(and_(*conditions)))
        role = result.scalar_one_or_none()

        if role is None:
            raise ValueError("角色不存在")

        # 删除现有权限关联（批量删除）
        await db.execute(
            delete(RolePermission).where(RolePermission.role_id == role_id)
        )
        await db.flush()  # 确保删除操作执行完毕后再添加新权限

        # 添加新权限关联
        for perm_id in data.permission_ids:
            perm_result = await db.execute(
                select(Permission).where(Permission.id == perm_id)
            )
            if perm_result.scalar_one_or_none():
                role_perm = RolePermission(
                    id=str(uuid.uuid4()),
                    role_id=role_id,
                    permission_id=perm_id,
                )
                db.add(role_perm)

        await db.commit()

    async def get_role_permissions(
        self,
        db: AsyncSession,
        role_id: str,
        tenant_id: Optional[str] = None,
    ) -> list[Permission]:
        """获取角色权限列表"""
        conditions = [Role.id == role_id, Role.is_deleted == False]
        if tenant_id:
            conditions.append(Role.tenant_id == tenant_id)

        result = await db.execute(select(Role).where(and_(*conditions)))
        role = result.scalar_one_or_none()

        if role is None:
            raise ValueError("角色不存在")

        return list(role.permissions)

    async def list_permissions(
        self,
        db: AsyncSession,
        module: Optional[str] = None,
    ) -> list[Permission]:
        """获取所有权限列表"""
        conditions = []
        if module:
            conditions.append(Permission.module == module)

        result = await db.execute(
            select(Permission).where(and_(*conditions) if conditions else True)
        )
        return list(result.scalars().all())


# 创建服务实例
role_service = RoleService()