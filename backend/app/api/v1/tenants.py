"""
租户管理API接口

提供租户CRUD、启用/禁用等接口
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.api.deps import get_current_user, require_super_admin, check_permission
from app.models.user import User
from app.schemas.tenant import TenantCreate, TenantUpdate, TenantResponse, TenantListResponse, TenantConfigUpdate, TenantAdminResponse, TenantAdminsResponse, TenantUserResponse, TenantUsersResponse, TenantUsersUpdate
from app.schemas.role import RoleListResponse
from app.schemas.common import ResponseBase, PageData
from app.services.tenant_service import tenant_service
from app.services.role_service import role_service


router = APIRouter(prefix="/tenants", tags=["租户管理"])


@router.post(
    "",
    response_model=ResponseBase[TenantResponse],
    dependencies=[Depends(require_super_admin)],
)
async def create_tenant(
    request: TenantCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """创建租户（仅超级管理员）

    只需提供租户名称和描述，系统自动生成：
    - 租户编码（基于名称拼音首字母）
    - 租户管理员角色
    - 普通用户角色

    管理员用户需通过"设置"功能分配。
    """
    try:
        result = await tenant_service.create_tenant(db, request, user.id)
        return ResponseBase(data=result, message="租户创建成功")
    except ValueError as e:
        error_code = 10001 if "名称" in str(e) else 10002 if "编码" in str(e) else 20004
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": error_code, "message": str(e)},
        )


@router.get(
    "",
    response_model=ResponseBase[PageData[TenantListResponse]],
)
async def list_tenants(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    name: str = Query(None),
    code: str = Query(None),
    status: int = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """查询租户列表"""
    # 超级管理员可查看所有租户，普通用户只能查看当前租户
    if user.tenant_id is None:
        result = await tenant_service.list_tenants(db, page, page_size, name, code, status)
    else:
        # 普通用户只能查看当前租户
        tenant = await tenant_service.get_tenant(db, user.tenant_id)
        result = PageData(
            items=[TenantListResponse(
                id=tenant.id,
                name=tenant.name,
                code=tenant.code,
                status=tenant.status,
                max_users=tenant.max_users,
                current_users=tenant.current_users,
                created_at=tenant.created_at,
            )],
            page=1,
            page_size=1,
            total=1,
            total_pages=1,
        )

    return ResponseBase(data=result)


@router.get("/{id}", response_model=ResponseBase[TenantResponse])
async def get_tenant(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """获取租户详情"""
    # 检查权限：超级管理员可查看任意租户，普通用户只能查看当前租户
    if user.tenant_id is None or user.tenant_id == id:
        try:
            result = await tenant_service.get_tenant(db, id)
            return ResponseBase(data=result)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": 40401, "message": str(e)},
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40302, "message": "无权访问其他租户"},
        )


@router.put(
    "/{id}",
    response_model=ResponseBase[TenantResponse],
    dependencies=[check_permission("tenant:edit")],
)
async def update_tenant(
    id: str,
    request: TenantUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """更新租户"""
    # 超级管理员可更新任意租户，租户管理员只能更新当前租户信息
    if user.tenant_id is None:
        try:
            result = await tenant_service.update_tenant(db, id, request)
            return ResponseBase(data=result)
        except ValueError as e:
            error_code = 10001 if "名称" in str(e) else 40401
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": error_code, "message": str(e)},
            )
    elif user.tenant_id == id:
        # 租户管理员只能更新基本信息，不能更新max_users等
        limited_update = TenantUpdate(
            name=request.name,
            description=request.description,
        )
        try:
            result = await tenant_service.update_tenant(db, id, limited_update)
            return ResponseBase(data=result)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": 10001, "message": str(e)},
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40302, "message": "无权操作"},
        )


@router.put("/{id}/enable", response_model=ResponseBase)
async def enable_tenant(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """启用租户（仅超级管理员）"""
    try:
        await tenant_service.enable_tenant(db, id)
        return ResponseBase(message="租户已启用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put("/{id}/disable", response_model=ResponseBase)
async def disable_tenant(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """禁用租户（仅超级管理员）"""
    try:
        await tenant_service.disable_tenant(db, id)
        return ResponseBase(message="租户已禁用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.delete("/{id}", response_model=ResponseBase)
async def delete_tenant(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """删除租户（仅超级管理员）"""
    try:
        await tenant_service.delete_tenant(db, id)
        return ResponseBase(message="租户已删除")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.get("/{id}/admins", response_model=ResponseBase[TenantAdminsResponse])
async def get_tenant_admins(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """获取租户管理员列表（仅超级管理员）"""
    try:
        admins = await tenant_service.get_tenant_admins(db, id)
        return ResponseBase(data=TenantAdminsResponse(
            admins=[TenantAdminResponse(
                id=admin.id,
                username=admin.username,
                real_name=admin.real_name,
                email=admin.email,
                status=admin.status,
            ) for admin in admins]
        ))
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put("/{id}/config", response_model=ResponseBase[TenantResponse])
async def update_tenant_config(
    id: str,
    request: TenantConfigUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """更新租户配置（仅超级管理员）

    可更新：
    - 租户配额（max_users）
    - 管理员姓名（admin_real_name）
    - 管理员邮箱（admin_email）
    """
    try:
        tenant = await tenant_service.update_tenant_config(db, id, request)
        return ResponseBase(data=await tenant_service.get_tenant(db, id), message="配置更新成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.get("/{id}/users", response_model=ResponseBase[TenantUsersResponse])
async def get_tenant_users(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """获取租户用户列表（仅超级管理员，过滤 admin 用户）"""
    try:
        users = await tenant_service.get_tenant_users(db, id)
        # 过滤掉 admin 用户
        filtered_users = [u for u in users if u.username != 'admin']
        return ResponseBase(data=TenantUsersResponse(
            users=[TenantUserResponse(
                id=u.id,
                username=u.username,
                real_name=u.real_name,
                email=u.email,
                status=u.status,
            ) for u in filtered_users]
        ))
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put("/{id}/users", response_model=ResponseBase[TenantResponse])
async def update_tenant_users(
    id: str,
    request: TenantUsersUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """更新租户用户列表（仅超级管理员）

    添加/移除租户下的用户
    """
    try:
        tenant = await tenant_service.update_tenant_users(db, id, request.user_ids)
        return ResponseBase(data=await tenant_service.get_tenant(db, id), message="用户列表更新成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20004, "message": str(e)},
        )


@router.get("/{id}/roles", response_model=ResponseBase[list[RoleListResponse]])
async def get_tenant_roles(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_super_admin),
):
    """获取租户下可用的角色列表（仅超级管理员）

    返回租户自定义角色 + 系统角色（TENANT_ADMIN, TENANT_USER）
    注意：不返回 SUPER_ADMIN 角色，该角色只能在系统层面分配
    """
    try:
        # 验证租户存在
        await tenant_service.get_tenant(db, id)
        # 获取角色列表（包含系统角色和租户自定义角色），过滤掉 SUPER_ADMIN
        result = await role_service.list_roles_by_tenant(db, id, page=1, page_size=100)
        # 过滤掉 SUPER_ADMIN 角色
        filtered_items = [r for r in result.items if r.code != 'SUPER_ADMIN']
        return ResponseBase(data=filtered_items)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )