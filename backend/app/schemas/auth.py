"""
认证Schema

定义认证相关的请求和响应数据结构
"""

from typing import Optional, List
from pydantic import BaseModel, Field


class UserTenantInfo(BaseModel):
    """用户租户信息Schema"""

    tenant_id: str = Field(..., description="租户ID")
    tenant_name: str = Field(..., description="租户名称")
    tenant_code: str = Field(..., description="租户编码")


class LoginRequest(BaseModel):
    """登录请求Schema"""

    username: str = Field(..., min_length=1, max_length=50, description="用户名")
    password: str = Field(..., min_length=1, max_length=50, description="密码")


class UserInfo(BaseModel):
    """用户信息Schema"""

    id: str = Field(..., description="用户ID")
    username: str = Field(..., description="用户名")
    real_name: str = Field(..., description="真实姓名")
    tenant_id: Optional[str] = Field(None, description="租户ID")
    tenant_name: Optional[str] = Field(None, description="租户名称")
    roles: List[str] = Field(default_factory=list, description="角色编码列表")
    role_names: List[str] = Field(default_factory=list, description="角色名称列表")
    permissions: List[str] = Field(default_factory=list, description="权限编码列表")
    force_change_password: bool = Field(False, description="是否需要强制修改密码")
    tenants: List[UserTenantInfo] = Field(default_factory=list, description="用户所属租户列表")


class LoginResponse(BaseModel):
    """登录响应Schema"""

    access_token: str = Field(..., description="访问令牌")
    refresh_token: str = Field(..., description="刷新令牌")
    expires_in: int = Field(..., description="过期时间（秒）")
    user: UserInfo = Field(..., description="用户信息")


class SwitchTenantRequest(BaseModel):
    """切换租户请求Schema"""

    tenant_id: str = Field(..., description="租户ID")


class SwitchTenantResponse(BaseModel):
    """切换租户响应Schema"""

    access_token: str = Field(..., description="新的访问令牌")
    refresh_token: str = Field(..., description="新的刷新令牌")
    expires_in: int = Field(..., description="过期时间（秒）")
    user: UserInfo = Field(..., description="用户信息")


class RefreshTokenRequest(BaseModel):
    """刷新Token请求Schema"""

    refresh_token: str = Field(..., description="刷新令牌")


class RefreshTokenResponse(BaseModel):
    """刷新Token响应Schema"""

    access_token: str = Field(..., description="新的访问令牌")
    expires_in: int = Field(..., description="过期时间（秒）")