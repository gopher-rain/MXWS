"""
工作空间API接口

提供工作空间CRUD和用户分配接口
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user_info, check_permission
from app.schemas.auth import UserInfo
from app.schemas.workspace import (
    WorkspaceCreate,
    WorkspaceUpdate,
    WorkspaceResponse,
    WorkspaceListResponse,
    WorkspaceUserAssign,
    WorkspaceUserResponse,
)
from app.schemas.common import ResponseBase, PageData
from app.services.workspace_service import workspace_service


router = APIRouter(prefix="/workspaces", tags=["工作空间"])


@router.get(
    "/my",
    response_model=ResponseBase[list[dict]],
)
async def get_my_workspaces(
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """
    获取当前用户所属的工作空间列表

    所有用户都可以访问此接口。
    租户管理员可以看到租户下所有工作空间，普通用户只能看到自己所属的工作空间。
    """
    if user_info.tenant_id is None:
        # 超级管理员没有工作空间
        return ResponseBase(data=[])

    # 判断是否是租户管理员
    is_tenant_admin = "TENANT_ADMIN" in user_info.roles

    result = await workspace_service.get_user_workspaces(
        db, user_info.id, user_info.tenant_id, is_tenant_admin
    )
    return ResponseBase(data=result)


@router.get(
    "",
    response_model=ResponseBase[PageData[WorkspaceListResponse]],
    dependencies=[check_permission("workspace:list:view")],
)
async def list_workspaces(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(10, ge=1, le=100, description="每页数量"),
    name: str | None = Query(None, description="名称筛选"),
    code: str | None = Query(None, description="编码筛选"),
    status: int | None = Query(None, description="状态筛选"),
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """
    查询工作空间列表

    仅租户管理员可访问，返回当前租户下的工作空间列表
    """
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    result = await workspace_service.list_workspaces(db, tenant_id, page, page_size, name, code, status)
    return ResponseBase(data=result)


@router.get(
    "/{id}",
    response_model=ResponseBase[WorkspaceResponse],
    dependencies=[check_permission("workspace:detail:view")],
)
async def get_workspace(
    id: str,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """获取工作空间详情"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        result = await workspace_service.get_workspace(db, id, tenant_id)
        return ResponseBase(data=result)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.post(
    "",
    response_model=ResponseBase[WorkspaceResponse],
    dependencies=[check_permission("workspace:create")],
)
async def create_workspace(
    request: WorkspaceCreate,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """创建工作空间"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        result = await workspace_service.create_workspace(db, request, tenant_id)
        return ResponseBase(data=result, message="工作空间创建成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )


@router.put(
    "/{id}",
    response_model=ResponseBase[WorkspaceResponse],
    dependencies=[check_permission("workspace:edit")],
)
async def update_workspace(
    id: str,
    request: WorkspaceUpdate,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """更新工作空间"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        result = await workspace_service.update_workspace(db, id, request, tenant_id)
        return ResponseBase(data=result, message="工作空间更新成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )


@router.delete(
    "/{id}",
    response_model=ResponseBase,
    dependencies=[check_permission("workspace:delete")],
)
async def delete_workspace(
    id: str,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """删除工作空间"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        await workspace_service.delete_workspace(db, id, tenant_id)
        return ResponseBase(message="工作空间已删除")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )


@router.put(
    "/{id}/enable",
    response_model=ResponseBase,
    dependencies=[check_permission("workspace:edit")],
)
async def enable_workspace(
    id: str,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """启用工作空间"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        await workspace_service.enable_workspace(db, id, tenant_id)
        return ResponseBase(message="工作空间已启用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )


@router.put(
    "/{id}/disable",
    response_model=ResponseBase,
    dependencies=[check_permission("workspace:edit")],
)
async def disable_workspace(
    id: str,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """禁用工作空间"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        await workspace_service.disable_workspace(db, id, tenant_id)
        return ResponseBase(message="工作空间已禁用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )


@router.get(
    "/{id}/users",
    response_model=ResponseBase[list[WorkspaceUserResponse]],
    dependencies=[check_permission("workspace:detail:view")],
)
async def get_workspace_users(
    id: str,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """获取工作空间下的用户列表"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        result = await workspace_service.get_workspace_users(db, id, tenant_id)
        return ResponseBase(data=result)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )


@router.put(
    "/{id}/users",
    response_model=ResponseBase,
    dependencies=[check_permission("workspace:assign-user")],
)
async def assign_workspace_users(
    id: str,
    request: WorkspaceUserAssign,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """为工作空间分配用户"""
    tenant_id = user_info.tenant_id
    if tenant_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员无权访问工作空间"},
        )

    try:
        await workspace_service.assign_users(db, id, request, tenant_id)
        return ResponseBase(message="用户分配成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )