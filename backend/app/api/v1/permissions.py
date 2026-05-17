"""
权限管理API接口

提供权限列表查询接口
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import check_permission
from app.schemas.role import PermissionResponse
from app.schemas.common import ResponseBase
from app.services.role_service import role_service


router = APIRouter(prefix="/permissions", tags=["权限管理"])


@router.get(
    "",
    response_model=ResponseBase[list[PermissionResponse]],
    dependencies=[check_permission("role:list:view")],
)
async def list_permissions(
    module: str = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """获取所有权限列表"""
    permissions = await role_service.list_permissions(db, module)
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