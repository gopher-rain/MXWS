"""
用户管理API接口

提供用户CRUD、启用/禁用、角色分配等接口
支持多租户：一个用户可以属于多个租户，每个租户可以有不同角色
"""

from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.api.deps import get_current_user, check_permission, get_current_user_info
from app.models.user import User
from app.models.user_role import UserRole
from app.schemas.auth import UserInfo
from app.schemas.user import (
    UserCreate,
    UserUpdate,
    UserResponse,
    UserListResponse,
    UserRoleAssign,
    UserTenantAssign,
    UserAssignToTenant,
    TenantUsersForAssign,
)
from app.schemas.role import RoleResponse, RoleListResponse
from app.schemas.common import ResponseBase, PageData
from app.services.user_service import user_service


router = APIRouter(prefix="/users", tags=["用户管理"])


@router.post(
    "",
    response_model=ResponseBase[UserResponse],
    dependencies=[check_permission("user:create")],
)
async def create_user(
    request: UserCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """创建用户（支持分配到多个租户）- 仅超级管理员"""
    try:
        result = await user_service.create_user(db, request, user.id)
        return ResponseBase(data=result)
    except ValueError as e:
        error_map = {
            "用户名": 20001,
            "邮箱": 20002,
            "手机": 20003,
            "用户编号": 20005,
            "密码": 20004,
            "租户": 10003,
        }
        error_code = 20001
        for key, code in error_map.items():
            if key in str(e):
                error_code = code
                break
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": error_code, "message": str(e)},
        )


@router.post(
    "/assign-to-tenant",
    response_model=ResponseBase,
)
async def assign_user_to_tenant(
    request: UserAssignToTenant,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """添加用户到当前租户

    拥有 user:assign:normal 权限的租户管理员可以将已有用户添加到当前租户
    超级管理员不支持此功能（可直接创建用户）
    用户会被自动分配 TENANT_USER 角色
    """
    # 超级管理员不支持此功能
    if "SUPER_ADMIN" in user_info.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员请使用用户创建功能"},
        )

    # 检查是否有 user:assign:normal 权限
    if "user:assign:normal" not in user_info.permissions:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "无权限添加用户"},
        )

    if not user_info.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 10003, "message": "无法确定当前租户"},
        )

    try:
        # 查找 TENANT_USER 角色
        from app.models.role import Role
        result = await db.execute(
            select(Role).where(
                Role.code == "TENANT_USER",
                (Role.tenant_id == user_info.tenant_id) | (Role.tenant_id.is_(None)),
                Role.is_deleted == False
            )
        )
        tenant_user_role = result.scalar_one_or_none()

        # 为每个用户分配租户和 TENANT_USER 角色
        for user_id in request.user_ids:
            await user_service.assign_tenants(db, user_id, [user_info.tenant_id])
            if tenant_user_role:
                await user_service.assign_roles(db, user_id, user_info.tenant_id, tenant_user_role.id)

        return ResponseBase(message="用户已添加到租户")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 10003, "message": str(e)},
        )


@router.post(
    "/remove-from-tenant",
    response_model=ResponseBase,
)
async def remove_user_from_tenant(
    request: UserAssignToTenant,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """从当前租户移除用户

    拥有 user:assign:normal 权限的租户管理员可以从当前租户移除用户
    超级管理员不支持此功能
    会同时移除用户在该租户下的角色
    """
    # 超级管理员不支持此功能
    if "SUPER_ADMIN" in user_info.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员请使用用户管理功能"},
        )

    # 检查是否有 user:assign:normal 权限
    if "user:assign:normal" not in user_info.permissions:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "无权限移除用户"},
        )

    if not user_info.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 10003, "message": "无法确定当前租户"},
        )

    try:
        # 从租户移除用户
        await user_service.remove_from_tenant(db, request.user_ids, user_info.tenant_id)
        return ResponseBase(message="用户已从租户移除")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 10003, "message": str(e)},
        )


@router.get(
    "/available-for-assign",
    response_model=ResponseBase[TenantUsersForAssign],
)
async def get_available_users_for_assign(
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """获取租户用户分配穿梭框数据

    返回两类用户列表：
    - available: 不在当前租户的用户（可添加）
    - assigned: 已在当前租户的用户（已分配）

    同时过滤掉 admin 用户
    """
    # 超级管理员不支持此功能
    if "SUPER_ADMIN" in user_info.roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "超级管理员请使用用户创建功能"},
        )

    if not user_info.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 10003, "message": "无法确定当前租户"},
        )

    try:
        # 获取穿梭框数据
        data = await user_service.list_for_tenant_assign(db, user_info.tenant_id)
        return ResponseBase(data=data)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": 50001, "message": str(e)},
        )


@router.get(
    "",
    response_model=ResponseBase[PageData[UserListResponse]],
    dependencies=[check_permission("user:list:view")],
)
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    keyword: str = Query(None, description="搜索关键字"),
    status: int = Query(None, description="状态筛选"),
    tenant_id: str = Query(None, description="按租户ID筛选"),
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """查询用户列表

    超级管理员（有SUPER_ADMIN角色）可查看所有用户，可通过tenant_id参数筛选指定租户的用户
    租户管理员只能查看本租户用户
    """
    # 超级管理员（tenant_id为None且有SUPER_ADMIN角色）可查看所有用户
    # 普通租户用户只能查看自己租户的用户
    if "SUPER_ADMIN" in user_info.roles:
        # 超级管理员：可传 tenant_id 参数筛选，或 None 查看所有
        filter_tenant_id = tenant_id
    else:
        # 租户用户：只能查看自己登录租户的用户
        filter_tenant_id = user_info.tenant_id

    result = await user_service.list_users(
        db, filter_tenant_id, page, page_size, keyword, status
    )
    return ResponseBase(data=result)


@router.get(
    "/{id}",
    response_model=ResponseBase[UserResponse],
    dependencies=[check_permission("user:detail:view")],
)
async def get_user(
    id: str,
    db: AsyncSession = Depends(get_db),
):
    """获取用户详情（包含所有租户和角色信息）"""
    try:
        result = await user_service.get_user(db, id)
        return ResponseBase(data=result)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put(
    "/{id}",
    response_model=ResponseBase[UserResponse],
    dependencies=[check_permission("user:edit")],
)
async def update_user(
    id: str,
    request: UserUpdate,
    db: AsyncSession = Depends(get_db),
):
    """更新用户"""
    try:
        result = await user_service.update_user(db, id, request)
        return ResponseBase(data=result)
    except ValueError as e:
        error_map = {
            "用户名": 20001,
            "邮箱": 20002,
            "手机": 20003,
            "用户编号": 20005,
        }
        error_code = 20001
        for key, code in error_map.items():
            if key in str(e):
                error_code = code
                break
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": error_code, "message": str(e)},
        )


@router.put("/{id}/enable", response_model=ResponseBase, dependencies=[check_permission("user:enable")])
async def enable_user(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """启用用户"""
    # 不能操作自己
    if user.id == id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": "不能操作自己的账号"},
        )
    try:
        await user_service.enable_user(db, id)
        return ResponseBase(message="用户已启用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put("/{id}/disable", response_model=ResponseBase, dependencies=[check_permission("user:disable")])
async def disable_user(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """禁用用户"""
    # 不能操作自己
    if user.id == id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": "不能操作自己的账号"},
        )
    try:
        await user_service.disable_user(db, id)
        return ResponseBase(message="用户已禁用")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.delete("/{id}", response_model=ResponseBase, dependencies=[check_permission("user:delete")])
async def delete_user(
    id: str,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """删除用户"""
    # 不能删除自己
    if user.id == id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": "不能删除自己的账号"},
        )
    # 不能删除 admin 账号
    target_user = await user_service.get_user_by_id(db, id)
    if target_user and target_user.username == 'admin':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": "系统管理员账号不能删除"},
        )
    try:
        await user_service.delete_user(db, id)
        return ResponseBase(message="用户已删除")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put(
    "/{id}/reset-password",
    response_model=ResponseBase,
    dependencies=[check_permission("user:reset-password")],
)
async def reset_password(
    id: str,
    db: AsyncSession = Depends(get_db),
):
    """重置用户密码，使用固定初始密码"""
    try:
        password = await user_service.reset_password(db, id)
        return ResponseBase(message=f"密码已重置为初始密码：{password}")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20004, "message": str(e)},
        )


@router.put(
    "/{id}/set-password",
    response_model=ResponseBase,
)
async def set_password(
    id: str,
    request: dict,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """设置密码 - 用户设置自己的新密码（不需要旧密码）"""
    # 只能设置自己的密码
    if str(user_info.id) != id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "只能设置自己的密码"},
        )

    new_password = request.get("new_password")

    if not new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20004, "message": "请提供新密码"},
        )

    try:
        await user_service.set_password(db, id, new_password)
        return ResponseBase(message="密码已重置")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20004, "message": str(e)},
        )


@router.put(
    "/{id}/change-password",
    response_model=ResponseBase,
)
async def change_password(
    id: str,
    request: dict,
    db: AsyncSession = Depends(get_db),
    user_info: UserInfo = Depends(get_current_user_info),
):
    """修改密码 - 用户修改自己的密码"""
    # 只能修改自己的密码
    if str(user_info.id) != id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": 40301, "message": "只能修改自己的密码"},
        )

    old_password = request.get("old_password")
    new_password = request.get("new_password")

    if not old_password or not new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20004, "message": "请提供旧密码和新密码"},
        )

    try:
        await user_service.change_password(db, id, old_password, new_password)
        return ResponseBase(message="密码已修改")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20004, "message": str(e)},
        )


@router.put(
    "/{id}/tenants",
    response_model=ResponseBase,
    dependencies=[check_permission("tenant:assign-user")],
)
async def assign_user_tenants(
    id: str,
    request: UserTenantAssign,
    db: AsyncSession = Depends(get_db),
):
    """为用户分配租户"""
    try:
        await user_service.assign_tenants(db, id, request.tenant_ids)
        return ResponseBase(message="租户分配成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 10003, "message": str(e)},
        )


@router.get(
    "/{id}/tenants",
    response_model=ResponseBase[list[UserTenantAssign]],
    dependencies=[check_permission("user:detail:view")],
)
async def get_user_tenants(
    id: str,
    db: AsyncSession = Depends(get_db),
):
    """获取用户租户列表"""
    try:
        tenants = await user_service.get_user_tenants(db, id)
        return ResponseBase(data=tenants)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )


@router.put(
    "/{id}/roles",
    response_model=ResponseBase,
    dependencies=[check_permission("role:assign-user")],
)
async def assign_user_roles(
    id: str,
    request: UserRoleAssign,
    db: AsyncSession = Depends(get_db),
):
    """为用户在指定租户分配角色（单个角色）"""
    try:
        await user_service.assign_roles(db, id, request.tenant_id, request.role_id)
        return ResponseBase(message="角色分配成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40401, "message": str(e)},
        )


@router.get(
    "/{id}/roles",
    response_model=ResponseBase[list[RoleListResponse]],
    dependencies=[check_permission("user:detail:view")],
)
async def get_user_roles(
    id: str,
    tenant_id: str = Query(..., description="租户ID"),
    db: AsyncSession = Depends(get_db),
):
    """获取用户在指定租户的角色列表"""
    try:
        roles = await user_service.get_user_roles(db, id, tenant_id)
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
                user_count=user_count,
                created_at=role.created_at,
            ))
        return ResponseBase(data=items)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": 40401, "message": str(e)},
        )