"""
用户租户关联模型

支持一个用户属于多个租户
"""

from datetime import datetime
from sqlalchemy import String, SmallInteger, Boolean, TIMESTAMP, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class UserTenant(Base):
    """用户租户关联表"""

    __tablename__ = "t_user_tenant"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_user.id"), nullable=False, comment="用户ID")
    tenant_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_tenant.id"), nullable=False, comment="租户ID")
    status: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1, comment="状态：1-启用，0-禁用")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")

    # 关系
    # user: Mapped["User"] = relationship("User", back_populates="user_tenants")
    # tenant: Mapped["Tenant"] = relationship("Tenant", back_populates="user_tenants")

    def __repr__(self):
        return f"<UserTenant user_id={self.user_id} tenant_id={self.tenant_id}>"