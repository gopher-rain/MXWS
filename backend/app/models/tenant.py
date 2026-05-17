"""
租户模型

定义租户表结构
"""

from datetime import datetime
from sqlalchemy import String, Integer, SmallInteger, Boolean, TIMESTAMP, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class Tenant(Base):
    """租户表模型"""

    __tablename__ = "t_tenant"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, comment="租户名称")
    code: Mapped[str] = mapped_column(String(50), nullable=False, unique=True, comment="租户编码")
    description: Mapped[str | None] = mapped_column(String(500), nullable=True, comment="租户描述")
    status: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1, comment="状态：1-启用，0-禁用")
    max_users: Mapped[int] = mapped_column(Integer, nullable=True, default=100, comment="最大用户数")
    expire_time: Mapped[datetime | None] = mapped_column(TIMESTAMP, nullable=True, comment="过期时间")
    created_by: Mapped[str | None] = mapped_column(UUID(as_uuid=False), nullable=True, comment="创建人ID")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, comment="是否删除")

    def __repr__(self):
        return f"<Tenant {self.name}>"