"""
服务包初始化

导出所有服务
"""

from app.services.auth_service import auth_service
from app.services.tenant_service import tenant_service
from app.services.user_service import user_service
from app.services.role_service import role_service

__all__ = [
    "auth_service",
    "tenant_service",
    "user_service",
    "role_service",
]