"""
菜单API路由
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.common import ResponseBase, PageData
from app.api.deps import get_current_user, check_permission
from app.models.user import User
from app.schemas.menu import (
    MenuCreate,
    MenuUpdate,
    MenuResponse,
    MenuListResponse,
    TenantMenuAssign,
    TenantMenuResponse,
)
from app.services.menu_service import menu_service

router = APIRouter(prefix="/menus", tags=["菜单管理"])


@router.get("", response_model=ResponseBase)
async def get_menu_list(
    status: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取菜单列表"""
    menus = await menu_service.get_list(db, status)
    return ResponseBase(
        data=MenuListResponse(
            items=[MenuResponse.model_validate(m) for m in menus],
            total=len(menus),
        )
    )


@router.post("", response_model=ResponseBase, dependencies=[check_permission("menu:create")])
async def create_menu(
    request: MenuCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """创建菜单"""
    try:
        menu = await menu_service.create(db, request.model_dump())
        return ResponseBase(data=MenuResponse.model_validate(menu), message="创建成功")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{id}", response_model=ResponseBase, dependencies=[check_permission("menu:edit")])
async def update_menu(
    id: str,
    request: MenuUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """更新菜单"""
    try:
        menu = await menu_service.update(db, id, request.model_dump(exclude_unset=True))
        return ResponseBase(data=MenuResponse.model_validate(menu), message="更新成功")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{id}", response_model=ResponseBase, dependencies=[check_permission("menu:delete")])
async def delete_menu(
    id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """删除菜单"""
    try:
        await menu_service.delete(db, id)
        return ResponseBase(message="删除成功")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ==================== 租户菜单管理 ====================

@router.get("/tenant/{tenant_id}", response_model=ResponseBase)
async def get_tenant_menus(
    
    tenant_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取租户的菜单列表"""
    menus = await menu_service.get_tenant_menus(db, tenant_id)
    return ResponseBase(data=[TenantMenuResponse(**m) for m in menus])


@router.put("/tenant/{tenant_id}", response_model=ResponseBase, dependencies=[check_permission("tenant:edit")])
async def assign_tenant_menus(
    tenant_id: str,
    request: TenantMenuAssign,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """为租户分配菜单"""
    try:
        await menu_service.assign_menus(db, tenant_id, request.menu_ids)
        return ResponseBase(message="分配成功")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))