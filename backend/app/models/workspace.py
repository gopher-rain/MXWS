"""
工作空间模型

定义工作空间表结构
"""

from datetime import datetime
from sqlalchemy import String, SmallInteger, Boolean, TIMESTAMP, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class Workspace(Base):
    """工作空间表模型"""

    __tablename__ = "t_workspace"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_tenant.id"), nullable=False, comment="所属租户ID")
    name: Mapped[str] = mapped_column(String(100), nullable=False, comment="工作空间名称")
    code: Mapped[str] = mapped_column(String(50), nullable=False, comment="工作空间编码")
    description: Mapped[str | None] = mapped_column(String(500), nullable=True, comment="工作空间描述")
    status: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1, comment="状态：1-启用，0-禁用")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, comment="是否删除")

    def __repr__(self):
        return f"<Workspace {self.name}>"