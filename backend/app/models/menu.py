"""
菜单模型

定义菜单表结构，用于前端导航菜单控制
"""

from datetime import datetime
from sqlalchemy import String, SmallInteger, Boolean, TIMESTAMP, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class Menu(Base):
    """菜单表模型"""

    __tablename__ = "t_menu"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(100), nullable=False, comment="菜单名称")
    code: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, comment="菜单编码")
    path: Mapped[str] = mapped_column(String(200), nullable=False, comment="路由路径")
    icon: Mapped[str | None] = mapped_column(String(100), nullable=True, comment="图标名称")
    sort: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment="排序")
    parent_id: Mapped[str | None] = mapped_column(UUID(as_uuid=False), nullable=True, comment="父菜单ID")
    status: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1, comment="状态：1-启用，0-禁用")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, comment="是否删除")

    def __repr__(self):
        return f"<Menu {self.name}>"