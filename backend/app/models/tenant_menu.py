"""
租户菜单关联模型

定义租户与菜单的关联关系，用于控制租户可访问的菜单
"""

from datetime import datetime
from sqlalchemy import String, SmallInteger, Boolean, TIMESTAMP, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class TenantMenu(Base):
    """租户菜单关联表"""

    __tablename__ = "t_tenant_menu"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_tenant.id"), nullable=False, comment="租户ID")
    menu_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_menu.id"), nullable=False, comment="菜单ID")
    status: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1, comment="状态：1-启用，0-禁用")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")

    def __repr__(self):
        return f"<TenantMenu tenant_id={self.tenant_id} menu_id={self.menu_id}>"