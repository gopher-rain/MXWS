"""
认证API接口

提供登录、登出、Token刷新、切换租户等接口
"""

from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_token
from app.api.deps import get_current_user, get_current_user_info
from app.models.user import User
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    RefreshTokenRequest,
    RefreshTokenResponse,
    UserInfo,
    SwitchTenantRequest,
    SwitchTenantResponse,
)
from app.schemas.user import PasswordChange
from app.schemas.common import ResponseBase
from app.services.auth_service import auth_service


router = APIRouter(prefix="/auth", tags=["认证"])


@router.post("/login", response_model=ResponseBase[LoginResponse])
async def login(
    request: LoginRequest,
    db: AsyncSession = Depends(get_db),
    http_request: Request = None,
):
    """
    用户登录

    不需要输入租户编码，系统自动选择上次登录的租户或第一个租户
    """
    try:
        ip_address = http_request.client.host if http_request else None
        result = await auth_service.login(
            db=db,
            username=request.username,
            password=request.password,
            ip_address=ip_address,
        )
        return ResponseBase(data=result)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": 40103, "message": str(e)},
        )


@router.post("/switch-tenant", response_model=ResponseBase[SwitchTenantResponse])
async def switch_tenant(
    request: SwitchTenantRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    切换租户

    用户切换到指定的租户，返回新的Token
    """
    try:
        result = await auth_service.switch_tenant(
            db=db,
            user=user,
            tenant_id=request.tenant_id,
        )
        return ResponseBase(data=SwitchTenantResponse(**result))
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 40001, "message": str(e)},
        )


@router.post("/logout", response_model=ResponseBase)
async def logout(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(HTTPBearer(auto_error=False)),
    db: AsyncSession = Depends(get_db),
):
    """用户登出"""
    # 尝试将token加入黑名单（如果有有效token）
    if credentials:
        token = credentials.credentials
        payload = decode_token(token)
        if payload and payload.get("type") == "access":
            user_id = payload.get("sub")
            jti = payload.get("jti")
            if user_id and jti:
                # 将token加入黑名单
                from app.core.redis import add_token_to_blacklist
                await add_token_to_blacklist(user_id, jti)

    # 无论token是否有效，都返回成功
    return ResponseBase(message="登出成功")


@router.post("/refresh", response_model=ResponseBase[RefreshTokenResponse])
async def refresh_token(
    request: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db),
):
    """刷新Token"""
    try:
        result = await auth_service.refresh_token(db, request.refresh_token)
        return ResponseBase(data=RefreshTokenResponse(**result))
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": 40101, "message": str(e)},
        )


@router.get("/me", response_model=ResponseBase[UserInfo])
async def get_me(
    user_info: UserInfo = Depends(get_current_user_info),
):
    """获取当前用户信息"""
    return ResponseBase(data=user_info)


@router.get("/permissions", response_model=ResponseBase[list[str]])
async def get_permissions(
    user_info: UserInfo = Depends(get_current_user_info),
):
    """获取当前用户权限列表"""
    return ResponseBase(data=user_info.permissions)


@router.put("/change-password", response_model=ResponseBase)
async def change_password(
    request: PasswordChange,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """修改密码"""
    try:
        await auth_service.change_password(db, user, request.old_password, request.new_password)
        return ResponseBase(message="密码修改成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20005, "message": str(e)},
        )


@router.put("/force-change-password", response_model=ResponseBase)
async def force_change_password(
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    强制修改密码（首次登录或重置密码后）

    不需要验证旧密码，但要求用户已登录且 force_change_password=True
    """
    if not user.force_change_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20006, "message": "用户无需强制修改密码"},
        )

    data = await request.json()
    new_password = data.get("new_password")

    if not new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20007, "message": "新密码不能为空"},
        )

    try:
        await auth_service.force_change_password(db, user, new_password)
        return ResponseBase(message="密码修改成功")
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": 20008, "message": str(e)},
        )