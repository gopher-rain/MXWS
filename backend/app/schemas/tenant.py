"""
租户Schema

定义租户相关的请求和响应数据结构
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator
import re


class TenantBase(BaseModel):
    """租户基础Schema"""

    name: str = Field(..., min_length=1, max_length=100, description="租户名称")
    code: Optional[str] = Field(None, min_length=1, max_length=50, description="租户编码（可选，系统自动生成）")
    description: Optional[str] = Field(None, max_length=500, description="租户描述")

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: Optional[str]) -> Optional[str]:
        """租户编码只能包含字母、数字、下划线"""
        if v is not None and not re.match(r"^[a-zA-Z0-9_]+$", v):
            raise ValueError("租户编码只能包含字母、数字、下划线")
        return v


class TenantCreate(TenantBase):
    """租户创建Schema

    超级管理员只需提供租户名称和描述，
    系统自动生成租户编码和内置角色。
    """

    max_users: Optional[int] = Field(default=100, ge=1, le=1000, description="最大用户数")
    expire_time: Optional[datetime] = Field(None, description="过期时间")


class TenantUpdate(BaseModel):
    """租户更新Schema"""

    name: Optional[str] = Field(None, min_length=1, max_length=100, description="租户名称")
    description: Optional[str] = Field(None, max_length=500, description="租户描述")
    max_users: Optional[int] = Field(None, ge=1, le=1000, description="最大用户数")
    expire_time: Optional[datetime] = Field(None, description="过期时间")


class TenantResponse(BaseModel):
    """租户响应Schema"""

    id: str = Field(..., description="租户ID")
    name: str = Field(..., description="租户名称")
    code: str = Field(..., description="租户编码")
    description: Optional[str] = Field(None, description="租户描述")
    status: int = Field(..., description="状态")
    max_users: int = Field(..., description="最大用户数")
    current_users: int = Field(default=0, description="当前用户数")
    expire_time: Optional[datetime] = Field(None, description="过期时间")
    created_at: datetime = Field(..., description="创建时间")

    class Config:
        from_attributes = True


class TenantListResponse(BaseModel):
    """租户列表响应Schema"""

    id: str
    name: str
    code: str
    description: Optional[str] = None
    status: int
    max_users: int
    current_users: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class TenantConfigUpdate(BaseModel):
    """租户配置更新Schema"""

    max_users: Optional[int] = Field(default=100000, ge=1, le=100000, description="最大用户数（固定100000）")
    admin_ids: Optional[list[str]] = Field(None, description="管理员用户ID列表（批量设置管理员）")


class TenantAdminResponse(BaseModel):
    """租户管理员响应Schema"""

    id: str = Field(..., description="管理员用户ID")
    username: str = Field(..., description="管理员用户名")
    real_name: str = Field(..., description="管理员姓名")
    email: Optional[str] = Field(None, description="管理员邮箱")
    status: int = Field(..., description="管理员状态")

    class Config:
        from_attributes = True


class TenantAdminsResponse(BaseModel):
    """租户管理员列表响应Schema"""

    admins: list[TenantAdminResponse] = Field(default_factory=list, description="管理员列表")


class TenantUserResponse(BaseModel):
    """租户用户响应Schema"""

    id: str = Field(..., description="用户ID")
    username: str = Field(..., description="用户名")
    real_name: str = Field(..., description="姓名")
    email: Optional[str] = Field(None, description="邮箱")
    status: int = Field(..., description="状态")

    class Config:
        from_attributes = True


class TenantUsersResponse(BaseModel):
    """租户用户列表响应Schema"""

    users: list[TenantUserResponse] = Field(default_factory=list, description="用户列表")


class TenantUsersUpdate(BaseModel):
    """租户用户更新Schema"""

    user_ids: list[str] = Field(..., description="用户ID列表")