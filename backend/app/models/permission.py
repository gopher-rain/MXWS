"""
权限模型

定义权限表结构
"""

from datetime import datetime
from sqlalchemy import String, Boolean, TIMESTAMP
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
import uuid

from app.core.database import Base


class Permission(Base):
    """权限表模型"""

    __tablename__ = "t_permission"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(100), nullable=False, comment="权限名称")
    code: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, comment="权限编码")
    module: Mapped[str] = mapped_column(String(50), nullable=False, comment="所属模块")
    resource: Mapped[str] = mapped_column(String(50), nullable=False, comment="资源名称")
    action: Mapped[str] = mapped_column(String(50), nullable=False, comment="操作类型")
    description: Mapped[str | None] = mapped_column(String(500), nullable=True, comment="权限描述")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")

    # 关系
    roles: Mapped[list["Role"]] = relationship(
        "Role",
        secondary="t_role_permission",
        back_populates="permissions",
        lazy="selectin",
    )

    def __repr__(self):
        return f"<Permission {self.code}>"