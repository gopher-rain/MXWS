"""
模型包初始化

导出所有数据库模型
"""

from app.models.tenant import Tenant
from app.models.user import User
from app.models.role import Role
from app.models.permission import Permission
from app.models.user_role import UserRole
from app.models.role_permission import RolePermission
from app.models.user_tenant import UserTenant
from app.models.menu import Menu
from app.models.tenant_menu import TenantMenu
from app.models.workspace import Workspace
from app.models.user_workspace import UserWorkspace

__all__ = [
    "Tenant",
    "User",
    "Role",
    "Permission",
    "UserRole",
    "RolePermission",
    "UserTenant",
    "Menu",
    "TenantMenu",
    "Workspace",
    "UserWorkspace",
]