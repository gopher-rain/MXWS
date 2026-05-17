"""
用户模型

定义用户表结构

注意：超级管理员tenant_id为NULL，租户用户tenant_id为租户ID
"""

from datetime import datetime
from sqlalchemy import String, Integer, SmallInteger, Boolean, TIMESTAMP, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
import uuid

from app.core.database import Base


class User(Base):
    """用户表模型"""

    __tablename__ = "t_user"

    id: Mapped[str] = mapped_column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id: Mapped[str | None] = mapped_column(UUID(as_uuid=False), ForeignKey("t_tenant.id"), nullable=True, comment="租户ID（超级管理员为NULL）")
    username: Mapped[str] = mapped_column(String(50), nullable=False, comment="用户名")
    user_no: Mapped[str | None] = mapped_column(String(50), nullable=True, comment="用户编号")
    password: Mapped[str] = mapped_column(String(255), nullable=False, comment="密码哈希")
    real_name: Mapped[str] = mapped_column(String(100), nullable=False, comment="姓名")
    email: Mapped[str | None] = mapped_column(String(100), nullable=True, comment="邮箱")
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True, comment="手机号")
    avatar: Mapped[str | None] = mapped_column(String(255), nullable=True, comment="头像URL")
    status: Mapped[int] = mapped_column(SmallInteger, nullable=False, default=1, comment="状态：1-启用，0-禁用")
    force_change_password: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, comment="首次登录强制修改密码")
    login_fail_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, comment="登录失败次数")
    lock_until: Mapped[datetime | None] = mapped_column(TIMESTAMP, nullable=True, comment="锁定截止时间")
    last_login_at: Mapped[datetime | None] = mapped_column(TIMESTAMP, nullable=True, comment="最后登录时间")
    last_login_ip: Mapped[str | None] = mapped_column(String(50), nullable=True, comment="最后登录IP")
    last_login_tenant_id: Mapped[str | None] = mapped_column(UUID(as_uuid=False), ForeignKey("t_tenant.id"), nullable=True, comment="最后登录租户ID")
    created_by: Mapped[str | None] = mapped_column(UUID(as_uuid=False), nullable=True, comment="创建人ID")
    created_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, comment="创建时间")
    updated_at: Mapped[datetime] = mapped_column(TIMESTAMP, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, comment="是否删除")

    # 关系
    roles: Mapped[list["Role"]] = relationship(
        "Role",
        secondary="t_user_role",
        back_populates="users",
        lazy="selectin",
    )

    def __repr__(self):
        return f"<User {self.username}>"

    @property
    def is_super_admin(self) -> bool:
        """是否为超级管理员"""
        return self.tenant_id is None

    @property
    def is_locked(self) -> bool:
        """账号是否被锁定"""
        if self.lock_until is None:
            return False
        return datetime.utcnow() < self.lock_until