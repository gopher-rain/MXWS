"""
用户Schema

定义用户相关的请求和响应数据结构
支持多租户：一个用户可以属于多个租户，每个租户可以有不同角色
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, field_validator


class UserBase(BaseModel):
    """用户基础Schema"""

    username: str = Field(..., min_length=3, max_length=50, description="用户名")
    user_no: str = Field(..., min_length=1, max_length=50, description="用户编号")
    real_name: str = Field(..., min_length=1, max_length=100, description="姓名")
    email: str = Field(..., max_length=100, description="邮箱")
    phone: str = Field(..., max_length=20, description="手机号")


class UserCreate(UserBase):
    """用户创建Schema"""

    role_ids: Optional[List[str]] = Field(None, description="角色ID列表")
    tenant_ids: Optional[List[str]] = Field(None, description="租户ID列表（可选，后续可通过设置分配）")


class UserUpdate(BaseModel):
    """用户更新Schema"""

    username: Optional[str] = Field(None, min_length=3, max_length=50, description="用户名")
    user_no: Optional[str] = Field(None, min_length=1, max_length=50, description="用户编号")
    real_name: Optional[str] = Field(None, min_length=1, max_length=100, description="姓名")
    email: Optional[str] = Field(None, max_length=100, description="邮箱")
    phone: Optional[str] = Field(None, max_length=20, description="手机号")


class UserTenantInfo(BaseModel):
    """用户租户信息Schema"""

    tenant_id: str = Field(..., description="租户ID")
    tenant_name: str = Field(..., description="租户名称")
    role: Optional[str] = Field(None, description="角色编码（单个角色）")
    role_name: Optional[str] = Field(None, description="角色名称")


class UserResponse(BaseModel):
    """用户响应Schema"""

    id: str = Field(..., description="用户ID")
    username: str = Field(..., description="用户名")
    user_no: Optional[str] = Field(None, description="用户编号")
    real_name: str = Field(..., description="真实姓名")
    email: Optional[str] = Field(None, description="邮箱")
    phone: Optional[str] = Field(None, description="手机号")
    avatar: Optional[str] = Field(None, description="头像URL")
    status: int = Field(..., description="状态")
    tenants: List[UserTenantInfo] = Field(default_factory=list, description="所属租户列表")
    last_login_at: Optional[datetime] = Field(None, description="最后登录时间")
    created_at: datetime = Field(..., description="创建时间")

    class Config:
        from_attributes = True


class UserListResponse(BaseModel):
    """用户列表响应Schema"""

    id: str
    username: str
    user_no: Optional[str]
    real_name: str
    email: Optional[str]
    phone: Optional[str]
    status: int
    tenants: List[UserTenantInfo] = []
    last_login_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


class UserRoleAssign(BaseModel):
    """用户角色分配Schema（支持多租户，每个租户单个角色）"""

    tenant_id: str = Field(..., description="租户ID")
    role_id: Optional[str] = Field(None, description="角色ID（单个角色）")


class UserTenantAssign(BaseModel):
    """用户租户分配Schema"""

    tenant_ids: List[str] = Field(..., description="租户ID列表")


class UserAssignToTenant(BaseModel):
    """添加用户到租户Schema"""

    user_ids: List[str] = Field(..., description="用户ID列表")


class TenantUsersForAssign(BaseModel):
    """租户用户分配穿梭框数据Schema"""

    available: List[UserListResponse] = Field(default_factory=list, description="可添加的用户（不在当前租户）")
    assigned: List[UserListResponse] = Field(default_factory=list, description="已分配的用户（在当前租户）")


class PasswordReset(BaseModel):
    """密码重置Schema"""

    new_password: str = Field(..., min_length=8, max_length=20, description="新密码")

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        """密码必须包含字母和数字"""
        if not any(c.isalpha() for c in v):
            raise ValueError("密码必须包含字母")
        if not any(c.isdigit() for c in v):
            raise ValueError("密码必须包含数字")
        return v


class PasswordChange(BaseModel):
    """密码修改Schema"""

    old_password: str = Field(..., description="原密码")
    new_password: str = Field(..., min_length=8, max_length=20, description="新密码")

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        """密码必须包含字母和数字"""
        if not any(c.isalpha() for c in v):
            raise ValueError("密码必须包含字母")
        if not any(c.isdigit() for c in v):
            raise ValueError("密码必须包含数字")
        return v