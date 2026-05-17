"""
角色Schema

定义角色相关的请求和响应数据结构
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class RoleBase(BaseModel):
    """角色基础Schema"""

    name: str = Field(..., min_length=1, max_length=50, description="角色名称")
    code: Optional[str] = Field(None, min_length=1, max_length=50, description="角色编码")
    description: Optional[str] = Field(None, max_length=500, description="角色描述")


class RoleCreate(RoleBase):
    """角色创建Schema"""

    permission_ids: Optional[List[str]] = Field(None, description="权限ID列表")


class RoleUpdate(BaseModel):
    """角色更新Schema"""

    name: Optional[str] = Field(None, min_length=1, max_length=50, description="角色名称")
    description: Optional[str] = Field(None, max_length=500, description="角色描述")


class RoleResponse(BaseModel):
    """角色响应Schema"""

    id: str = Field(..., description="角色ID")
    name: str = Field(..., description="角色名称")
    code: str = Field(..., description="角色编码")
    description: Optional[str] = Field(None, description="角色描述")
    is_system: bool = Field(..., description="是否系统角色")
    status: int = Field(default=1, description="状态：1-启用，0-禁用")
    user_count: int = Field(default=0, description="关联用户数")
    created_at: datetime = Field(..., description="创建时间")

    class Config:
        from_attributes = True


class RoleListResponse(BaseModel):
    """角色列表响应Schema"""

    id: str
    name: str
    code: str
    description: Optional[str]
    is_system: bool
    status: int = 1
    user_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class RolePermissionAssign(BaseModel):
    """角色权限分配Schema"""

    permission_ids: List[str] = Field(..., description="权限ID列表")


class PermissionResponse(BaseModel):
    """权限响应Schema"""

    id: str = Field(..., description="权限ID")
    name: str = Field(..., description="权限名称")
    code: str = Field(..., description="权限编码")
    module: str = Field(..., description="所属模块")
    resource: str = Field(..., description="资源名称")
    action: str = Field(..., description="操作类型")
    description: Optional[str] = Field(None, description="权限描述")

    class Config:
        from_attributes = True