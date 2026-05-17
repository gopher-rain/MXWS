"""
用户工作空间关联模型

支持一个用户属于多个工作空间
"""

from datetime import datetime
from sqlalchemy import String, Boolean, TIMESTAMP, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column
import uuid

from app.core.database import Base


class UserWorkspace(Base):
    """用户工作空间关联表"""

    __tablename__ = "t_user_workspace"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_user.id"), nullable=False, comment="用户ID")
    workspace_id: Mapped[str] = mapped_column(UUID(as_uuid=False), ForeignKey("t_workspace.id"), nullable=False, comment="工作空间ID")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")

    def __repr__(self):
        return f"<UserWorkspace user_id={self.user_id} workspace_id={self.workspace_id}>"