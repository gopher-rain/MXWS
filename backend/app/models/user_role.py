"""
用户角色关联模型

定义用户在某租户下的角色
"""

from datetime import datetime
from sqlalchemy import String, TIMESTAMP, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class UserRole(Base):
    """用户角色关联表（支持用户在不同租户有不同角色）"""

    __tablename__ = "t_user_role"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_user.id"), nullable=False, comment="用户ID")
    role_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_role.id"), nullable=False, comment="角色ID")
    tenant_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_tenant.id"), nullable=False, comment="租户ID")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")

    __table_args__ = (
        UniqueConstraint("user_id", "role_id", "tenant_id", name="uk_user_role_tenant"),
    )