"""
工作空间服务

提供工作空间CRUD业务逻辑
"""

from typing import Optional
import uuid
import time

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func, delete

from app.models.workspace import Workspace
from app.models.user_workspace import UserWorkspace
from app.models.user import User
from app.schemas.workspace import WorkspaceCreate, WorkspaceUpdate, WorkspaceResponse, WorkspaceListResponse, WorkspaceUserAssign, WorkspaceUserResponse
from app.schemas.common import PageData


class WorkspaceService:
    """工作空间服务类"""

    async def list_workspaces(
        self,
        db: AsyncSession,
        tenant_id: str,
        page: int = 1,
        page_size: int = 10,
        name: Optional[str] = None,
        code: Optional[str] = None,
        status: Optional[int] = None,
    ) -> PageData[WorkspaceListResponse]:
        """
        查询工作空间列表

        Args:
            db: 数据库会话
            tenant_id: 租户ID
            page: 页码
            page_size: 每页数量
            name: 名称筛选（同时匹配编码）
            code: 编码筛选
            status: 状态筛选

        Returns:
            PageData[WorkspaceListResponse]: 分页工作空间列表
        """
        # 构建查询条件
        conditions = [Workspace.tenant_id == tenant_id, Workspace.is_deleted == False]
        if name:
            # 名称和编码是OR关系
            conditions.append(or_(Workspace.name.ilike(f"%{name}%"), Workspace.code.ilike(f"%{name}%")))
        if status is not None:
            conditions.append(Workspace.status == status)

        # 查询总数
        count_result = await db.execute(
            select(func.count()).select_from(Workspace).where(and_(*conditions))
        )
        total = count_result.scalar() or 0

        # 查询列表
        offset = (page - 1) * page_size
        result = await db.execute(
            select(Workspace).where(and_(*conditions)).order_by(Workspace.created_at.desc()).offset(offset).limit(page_size)
        )
        workspaces = result.scalars().all()

        # 批量查询所有工作空间的用户数（避免N+1查询）
        workspace_ids = [ws.id for ws in workspaces]
        user_count_result = await db.execute(
            select(UserWorkspace.workspace_id, func.count())
            .where(UserWorkspace.workspace_id.in_(workspace_ids))
            .group_by(UserWorkspace.workspace_id)
        )
        user_counts = {row[0]: row[1] for row in user_count_result.all()}

        # 构建响应列表
        workspace_list = []
        for ws in workspaces:
            user_count = user_counts.get(ws.id, 0)
            workspace_list.append(WorkspaceListResponse(
                id=str(ws.id),
                tenant_id=str(ws.tenant_id),
                name=ws.name,
                code=ws.code,
                description=ws.description,
                status=ws.status,
                user_count=user_count,
                created_at=ws.created_at,
            ))

        total_pages = (total + page_size - 1) // page_size if page_size > 0 else 0

        return PageData(
            items=workspace_list,
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
        )

    async def get_workspace(
        self,
        db: AsyncSession,
        workspace_id: str,
        tenant_id: str,
    ) -> WorkspaceResponse:
        """
        获取工作空间详情

        Args:
            db: 数据库会话
            workspace_id: 工作空间ID
            tenant_id: 租户ID

        Returns:
            WorkspaceResponse: 工作空间详情
        """
        result = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.id == workspace_id,
                    Workspace.tenant_id == tenant_id,
                    Workspace.is_deleted == False,
                )
            )
        )
        workspace = result.scalar_one_or_none()

        if workspace is None:
            raise ValueError("工作空间不存在")

        # 查询用户数量
        user_count_result = await db.execute(
            select(func.count()).select_from(UserWorkspace).where(UserWorkspace.workspace_id == workspace.id)
        )
        user_count = user_count_result.scalar() or 0

        return WorkspaceResponse(
            id=str(workspace.id),
            tenant_id=str(workspace.tenant_id),
            name=workspace.name,
            code=workspace.code,
            description=workspace.description,
            status=workspace.status,
            user_count=user_count,
            created_at=workspace.created_at,
        )

    async def create_workspace(
        self,
        db: AsyncSession,
        data: WorkspaceCreate,
        tenant_id: str,
    ) -> WorkspaceResponse:
        """
        创建工作空间

        Args:
            db: 数据库会话
            data: 创建数据
            tenant_id: 租户ID

        Returns:
            WorkspaceResponse: 创建的工作空间
        """
        # 自动生成编码（如果未提供）
        code = data.code
        if not code:
            # 查询当前租户下的工作空间数量，生成序号
            count_result = await db.execute(
                select(func.count()).select_from(Workspace).where(
                    and_(
                        Workspace.tenant_id == tenant_id,
                        Workspace.is_deleted == False,
                    )
                )
            )
            count = count_result.scalar() or 0
            # 生成编码：WS + 3位序号，如 WS001, WS002
            code = f"WS{str(count + 1).zfill(3)}"

        # 检查编码是否已存在
        existing = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.tenant_id == tenant_id,
                    Workspace.code == code,
                    Workspace.is_deleted == False,
                )
            )
        )
        if existing.scalar_one_or_none():
            # 如果自动生成的编码冲突，使用时间戳
            code = f"WS{int(time.time() * 1000) % 100000}"

        # 创建工作空间
        workspace = Workspace(
            id=str(uuid.uuid4()),
            tenant_id=tenant_id,
            name=data.name,
            code=code,
            description=data.description,
            status=1,
        )
        db.add(workspace)
        await db.commit()
        await db.refresh(workspace)

        return WorkspaceResponse(
            id=str(workspace.id),
            tenant_id=str(workspace.tenant_id),
            name=workspace.name,
            code=workspace.code,
            description=workspace.description,
            status=workspace.status,
            user_count=0,
            created_at=workspace.created_at,
        )

    async def update_workspace(
        self,
        db: AsyncSession,
        workspace_id: str,
        data: WorkspaceUpdate,
        tenant_id: str,
    ) -> WorkspaceResponse:
        """
        更新工作空间

        Args:
            db: 数据库会话
            workspace_id: 工作空间ID
            data: 更新数据
            tenant_id: 租户ID

        Returns:
            WorkspaceResponse: 更新后的工作空间
        """
        result = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.id == workspace_id,
                    Workspace.tenant_id == tenant_id,
                    Workspace.is_deleted == False,
                )
            )
        )
        workspace = result.scalar_one_or_none()

        if workspace is None:
            raise ValueError("工作空间不存在")

        # 更新字段
        if data.name is not None:
            workspace.name = data.name
        if data.description is not None:
            workspace.description = data.description

        await db.commit()
        await db.refresh(workspace)

        # 查询用户数量
        user_count_result = await db.execute(
            select(func.count()).select_from(UserWorkspace).where(UserWorkspace.workspace_id == workspace.id)
        )
        user_count = user_count_result.scalar() or 0

        return WorkspaceResponse(
            id=str(workspace.id),
            tenant_id=str(workspace.tenant_id),
            name=workspace.name,
            code=workspace.code,
            description=workspace.description,
            status=workspace.status,
            user_count=user_count,
            created_at=workspace.created_at,
        )

    async def delete_workspace(
        self,
        db: AsyncSession,
        workspace_id: str,
        tenant_id: str,
    ) -> None:
        """
        删除工作空间（软删除）

        Args:
            db: 数据库会话
            workspace_id: 工作空间ID
            tenant_id: 租户ID
        """
        result = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.id == workspace_id,
                    Workspace.tenant_id == tenant_id,
                    Workspace.is_deleted == False,
                )
            )
        )
        workspace = result.scalar_one_or_none()

        if workspace is None:
            raise ValueError("工作空间不存在")

        # 删除用户关联
        await db.execute(
            delete(UserWorkspace).where(UserWorkspace.workspace_id == workspace_id)
        )

        # 软删除工作空间
        workspace.is_deleted = True
        await db.commit()

    async def enable_workspace(
        self,
        db: AsyncSession,
        workspace_id: str,
        tenant_id: str,
    ) -> None:
        """启用工作空间"""
        result = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.id == workspace_id,
                    Workspace.tenant_id == tenant_id,
                    Workspace.is_deleted == False,
                )
            )
        )
        workspace = result.scalar_one_or_none()

        if workspace is None:
            raise ValueError("工作空间不存在")

        workspace.status = 1
        await db.commit()

    async def disable_workspace(
        self,
        db: AsyncSession,
        workspace_id: str,
        tenant_id: str,
    ) -> None:
        """禁用工作空间"""
        result = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.id == workspace_id,
                    Workspace.tenant_id == tenant_id,
                    Workspace.is_deleted == False,
                )
            )
        )
        workspace = result.scalar_one_or_none()

        if workspace is None:
            raise ValueError("工作空间不存在")

        workspace.status = 0
        await db.commit()

    async def get_workspace_users(
        self,
        db: AsyncSession,
        workspace_id: str,
        tenant_id: str,
    ) -> list[WorkspaceUserResponse]:
        """
        获取工作空间下的用户列表

        Args:
            db: 数据库会话
            workspace_id: 工作空间ID
            tenant_id: 租户ID

        Returns:
            list[WorkspaceUserResponse]: 用户列表
        """
        # 验证工作空间存在
        ws_result = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.id == workspace_id,
                    Workspace.tenant_id == tenant_id,
                    Workspace.is_deleted == False,
                )
            )
        )
        if ws_result.scalar_one_or_none() is None:
            raise ValueError("工作空间不存在")

        # 查询工作空间下的用户
        result = await db.execute(
            select(User).join(UserWorkspace, User.id == UserWorkspace.user_id).where(
                and_(
                    UserWorkspace.workspace_id == workspace_id,
                    User.is_deleted == False,
                )
            )
        )
        users = result.scalars().all()

        return [
            WorkspaceUserResponse(
                id=str(user.id),
                username=user.username,
                real_name=user.real_name,
                email=user.email,
                status=user.status,
            )
            for user in users
        ]

    async def assign_users(
        self,
        db: AsyncSession,
        workspace_id: str,
        data: WorkspaceUserAssign,
        tenant_id: str,
    ) -> None:
        """
        为工作空间分配用户

        Args:
            db: 数据库会话
            workspace_id: 工作空间ID
            data: 用户ID列表
            tenant_id: 租户ID
        """
        # 验证工作空间存在
        ws_result = await db.execute(
            select(Workspace).where(
                and_(
                    Workspace.id == workspace_id,
                    Workspace.tenant_id == tenant_id,
                    Workspace.is_deleted == False,
                )
            )
        )
        if ws_result.scalar_one_or_none() is None:
            raise ValueError("工作空间不存在")

        # 删除现有关联
        await db.execute(
            delete(UserWorkspace).where(UserWorkspace.workspace_id == workspace_id)
        )
        await db.flush()

        # 添加新关联
        for user_id in data.user_ids:
            # 验证用户属于当前租户
            user_result = await db.execute(
                select(User).where(
                    and_(
                        User.id == user_id,
                        User.is_deleted == False,
                    )
                )
            )
            user = user_result.scalar_one_or_none()
            if user is None:
                raise ValueError(f"用户 '{user_id}' 不存在")

            user_workspace = UserWorkspace(
                id=str(uuid.uuid4()),
                user_id=user_id,
                workspace_id=workspace_id,
            )
            db.add(user_workspace)

        await db.commit()

    async def get_user_workspaces(
        self,
        db: AsyncSession,
        user_id: str,
        tenant_id: str,
        is_tenant_admin: bool = False,
    ) -> list[dict]:
        """
        获取用户所属的工作空间列表

        Args:
            db: 数据库会话
            user_id: 用户ID
            tenant_id: 租户ID
            is_tenant_admin: 是否是租户管理员

        Returns:
            list[dict]: 工作空间列表 [{id, name, code}]
        """
        if is_tenant_admin:
            # 租户管理员可以看到租户下所有启用的工作空间
            result = await db.execute(
                select(Workspace).where(
                    and_(
                        Workspace.tenant_id == tenant_id,
                        Workspace.is_deleted == False,
                        Workspace.status == 1,
                    )
                ).order_by(Workspace.name)
            )
            workspaces = result.scalars().all()
        else:
            # 普通用户只能看到自己所属的工作空间
            result = await db.execute(
                select(Workspace).join(UserWorkspace, Workspace.id == UserWorkspace.workspace_id).where(
                    and_(
                        UserWorkspace.user_id == user_id,
                        Workspace.tenant_id == tenant_id,
                        Workspace.is_deleted == False,
                        Workspace.status == 1,
                    )
                ).order_by(Workspace.name)
            )
            workspaces = result.scalars().all()

        return [
            {
                "id": str(ws.id),
                "name": ws.name,
                "code": ws.code,
            }
            for ws in workspaces
        ]


# 创建服务实例
workspace_service = WorkspaceService()