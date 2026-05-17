"""
角色管理API接口

提供角色CRUD、权限分配等接口
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user, get_tenant_id, check_permission, get_current_user_info
from app.models.user import User
from app.schemas.auth import UserInfo
from app.schemas.role import (
    RoleCreate,
    RoleUpdate,
    RoleResponse,
    RoleListResponse,
    RolePermissionAssign,
    PermissionResponse,
)
from app.schemas.common import ResponseBase, PageData
from app.services.role_service import role_service


router = APIRouter(prefix="/roles", tags=["角色管理"])


@router.post(
    "",
    response_model=ResponseBase[RoleResponse],
    dependencies=[check_permission("role:create")],
)
async def create_role(
    request: RoleCreate,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    """创建角色"""
    try:
        result = await role_service.create_role(db, tenant_id, request)
        return ResponseBase(data=result)
    except ValueError as e:
        error_code = 30001 if "名称" in str(e) else 30002 if "编码" in str(e) else 40001
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": error_code, "message": str(e)},
        )


@router.get(
    "",
    response_model=ResponseBase[PageData[RoleListResponse]],
    dependencies=[check_permission("role:list:view")],
)
async def list_roles(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    name: str = Query(None),
    code: str = Query(None),
    status: int = Query(None),
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """查询角色列表

    超级管理员只显示系统角色（tenant_id=NULL）
    租户管理员只显示当前租户下创建的角色
    """
    result = await role_service.list_roles(db, user_info, page, page_size, name, code, status)
    return ResponseBase(data=result)


@router.get(
    "/{id}",
    response_model=ResponseBase[RoleResponse],
    dependencies=[check_permission("role:detail:view")],
)
async def get_role(
    id: str,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    """获取角色详情"""
    try:
        result = await role_service.get_role(db, id, tenant_id)
        return ResponseBase(data=result)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put(
    "/{id}",
    response_model=ResponseBase[RoleResponse],
    dependencies=[check_permission("role:edit")],
)
async def update_role(
    id: str,
    request: RoleUpdate,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    """更新角色"""
    try:
        result = await role_service.update_role(db, id, request, tenant_id)
        return ResponseBase(data=result)
    except ValueError as e:
        error_code = 30003 if "系统" in str(e) else 40401
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": error_code, "message": str(e)},
        )


@router.delete("/{id}", response_model=ResponseBase)
async def delete_role(
    id: str,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
    _: UserInfo = check_permission("role:delete"),
):
    """删除角色"""
    try:
        await role_service.delete_role(db, id, tenant_id)
        return ResponseBase(message="角色已删除")
    except ValueError as e:
        error_code = 30003 if "系统" in str(e) else 30004 if "用户" in str(e) else 40401
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": error_code, "message": str(e)},
        )


@router.put("/{id}/enable", response_model=ResponseBase)
async def enable_role(
    id: str,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
    _: UserInfo = check_permission("role:edit"),
):
    """启用角色"""
    try:
        await role_service.enable_role(db, id, tenant_id)
        return ResponseBase(message="角色已启用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40401, "message": str(e)},
        )


@router.put("/{id}/disable", response_model=ResponseBase)
async def disable_role(
    id: str,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
    _: UserInfo = check_permission("role:edit"),
):
    """禁用角色"""
    try:
        await role_service.disable_role(db, id, tenant_id)
        return ResponseBase(message="角色已禁用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40401, "message": str(e)},
        )


@router.put(
    "/{id}/permissions",
    response_model=ResponseBase,
    dependencies=[check_permission("role:assign-permission")],
)
async def assign_role_permissions(
    id: str,
    request: RolePermissionAssign,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """为角色分配权限"""
    # 判断是否是超级管理员（tenant_id 为空）
    is_super_admin = user_info.tenant_id is None
    tenant_id = user_info.tenant_id if not is_super_admin else None
    try:
        await role_service.assign_permissions(db, id, request, tenant_id, is_super_admin)
        return ResponseBase(message="权限分配成功")
    except ValueError as e:
        error_code = 30003 if "系统" in str(e) else 40401
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": error_code, "message": str(e)},
        )


@router.get(
    "/{id}/permissions",
    response_model=ResponseBase[list[PermissionResponse]],
    dependencies=[check_permission("role:detail:view")],
)
async def get_role_permissions(
    id: str,
    db: AsyncSession = Depends(get_db),
    tenant_id: str = Depends(get_tenant_id),
):
    """获取角色权限列表"""
    try:
        permissions = await role_service.get_role_permissions(db, id, tenant_id)
        items = [
            PermissionResponse(
                id=perm.id,
                name=perm.name,
                code=perm.code,
                module=perm.module,
                resource=perm.resource,
                action=perm.action,
                description=perm.description,
            )
            for perm in permissions
        ]
        return ResponseBase(data=items)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )