"""
公共Schema

定义通用的响应结构和分页模型
"""

from typing import Generic, TypeVar, Optional, List
from pydantic import BaseModel, Field


DataT = TypeVar("DataT")


class ResponseBase(BaseModel, Generic[DataT]):
    """统一响应结构"""

    code: int = Field(default=200, description="响应码")
    message: str = Field(default="success", description="响应消息")
    data: Optional[DataT] = Field(default=None, description="响应数据")


class PageInfo(BaseModel):
    """分页信息"""

    page: int = Field(default=1, ge=1, description="当前页码")
    page_size: int = Field(default=10, ge=1, le=100, description="每页数量")
    total: int = Field(default=0, description="总记录数")
    total_pages: int = Field(default=0, description="总页数")


class PageData(BaseModel, Generic[DataT]):
    """分页数据"""

    items: List[DataT] = Field(default_factory=list, description="数据列表")
    page: int = Field(default=1, description="当前页码")
    page_size: int = Field(default=10, description="每页数量")
    total: int = Field(default=0, description="总记录数")
    total_pages: int = Field(default=0, description="总页数")


class ErrorResponse(BaseModel):
    """错误响应"""

    code: int = Field(description="错误码")
    message: str = Field(description="错误消息")
    data: None = Field(default=None)