"""
菜单Schema

定义菜单相关的请求和响应数据结构
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class MenuBase(BaseModel):
    """菜单基础Schema"""
    name: str = Field(..., description="菜单名称", max_length=100)
    code: str = Field(..., description="菜单编码", max_length=100)
    path: str = Field(..., description="路由路径", max_length=200)
    icon: Optional[str] = Field(None, description="图标名称", max_length=100)
    sort: int = Field(0, description="排序")
    parent_id: Optional[str] = Field(None, description="父菜单ID")
    status: int = Field(1, description="状态：1-启用，0-禁用")


class MenuCreate(MenuBase):
    """创建菜单Schema"""
    pass


class MenuUpdate(BaseModel):
    """更新菜单Schema"""
    name: Optional[str] = Field(None, description="菜单名称", max_length=100)
    code: Optional[str] = Field(None, description="菜单编码", max_length=100)
    path: Optional[str] = Field(None, description="路由路径", max_length=200)
    icon: Optional[str] = Field(None, description="图标名称", max_length=100)
    sort: Optional[int] = Field(None, description="排序")
    parent_id: Optional[str] = Field(None, description="父菜单ID")
    status: Optional[int] = Field(None, description="状态")


class MenuResponse(MenuBase):
    """菜单响应Schema"""
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MenuListResponse(BaseModel):
    """菜单列表响应Schema"""
    items: List[MenuResponse]
    total: int


class TenantMenuAssign(BaseModel):
    """租户菜单分配Schema"""
    menu_ids: List[str] = Field(..., description="菜单ID列表")


class TenantMenuResponse(BaseModel):
    """租户菜单响应Schema"""
    menu_id: str
    menu_name: str
    menu_code: str
    menu_path: str
    menu_icon: Optional[str]
    menu_sort: int
    status: int

    class Config:
        from_attributes = True