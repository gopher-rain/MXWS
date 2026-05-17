"""
角色权限关联模型

定义角色和权限的多对多关系
"""

from datetime import datetime
from sqlalchemy import String, TIMESTAMP, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class RolePermission(Base):
    """角色权限关联表"""

    __tablename__ = "t_role_permission"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    role_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_role.id"), nullable=False, comment="角色ID")
    permission_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_permission.id"), nullable=False, comment="权限ID")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")

    __table_args__ = (
        UniqueConstraint("role_id", "permission_id", name="uk_role_perm"),
    )