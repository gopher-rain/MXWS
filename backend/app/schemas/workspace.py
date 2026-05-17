"""
工作空间Schema

定义工作空间相关的请求和响应数据结构
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class WorkspaceBase(BaseModel):
    """工作空间基础Schema"""

    name: str = Field(..., min_length=1, max_length=100, description="工作空间名称")
    code: Optional[str] = Field(None, max_length=50, description="工作空间编码（可选，不填则自动生成）")
    description: Optional[str] = Field(None, max_length=500, description="工作空间描述")


class WorkspaceCreate(WorkspaceBase):
    """工作空间创建Schema"""


class WorkspaceUpdate(BaseModel):
    """工作空间更新Schema"""

    name: Optional[str] = Field(None, min_length=1, max_length=100, description="工作空间名称")
    description: Optional[str] = Field(None, max_length=500, description="工作空间描述")


class WorkspaceResponse(BaseModel):
    """工作空间响应Schema"""

    id: str = Field(..., description="工作空间ID")
    tenant_id: str = Field(..., description="所属租户ID")
    name: str = Field(..., description="工作空间名称")
    code: str = Field(..., description="工作空间编码")
    description: Optional[str] = Field(None, description="工作空间描述")
    status: int = Field(..., description="状态")
    user_count: int = Field(default=0, description="关联用户数")
    created_at: datetime = Field(..., description="创建时间")

    class Config:
        from_attributes = True


class WorkspaceListResponse(BaseModel):
    """工作空间列表响应Schema"""

    id: str
    tenant_id: str
    name: str
    code: str
    description: Optional[str]
    status: int
    user_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True


class WorkspaceUserAssign(BaseModel):
    """工作空间用户分配Schema"""

    user_ids: List[str] = Field(..., description="用户ID列表")


class WorkspaceUserResponse(BaseModel):
    """工作空间用户响应Schema"""

    id: str = Field(..., description="用户ID")
    username: str = Field(..., description="用户名")
    real_name: str = Field(..., description="真实姓名")
    email: Optional[str] = Field(None, description="邮箱")
    status: int = Field(..., description="状态")

    class Config:
        from_attributes = True