"""
角色模型

定义角色表结构

注意：系统角色tenant_id为NULL，租户角色tenant_id为租户ID
"""

from datetime import datetime
from sqlalchemy import String, Boolean, TIMESTAMP, ForeignKey, SmallInteger
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
import uuid

from app.core.database import Base


class Role(Base):
    """角色表模型"""

    __tablename__ = "t_role"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id: Mapped[str | None] = mapped_column(UUID(as_uuid=False), ForeignKey("t_tenant.id"), nullable=True, comment="租户ID（系统角色为NULL）")
    name: Mapped[str] = mapped_column(String(50), nullable=False, comment="角色名称")
    code: Mapped[str] = mapped_column(String(50), nullable=False, comment="角色编码")
    description: Mapped[str | None] = mapped_column(String(500), nullable=True, comment="角色描述")
    is_system: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, comment="是否系统角色")
    status: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1, comment="状态：1-启用，0-禁用")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, comment="是否删除")

    # 关系
    users: Mapped[list["User"]] = relationship(
        "User",
        secondary="t_user_role",
        back_populates="roles",
        lazy="selectin",
    )
    permissions: Mapped[list["Permission"]] = relationship(
        "Permission",
        secondary="t_role_permission",
        back_populates="roles",
        lazy="selectin",
    )

    def __repr__(self):
        return f"<Role {self.code}>"

    @property
    def is_system_role(self) -> bool:
        """是否为系统预置角色"""
        return self.is_system