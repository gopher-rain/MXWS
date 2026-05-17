"""
API路由包初始化
"""

from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.tenants import router as tenant_router
from app.api.v1.users import router as user_router
from app.api.v1.roles import router as role_router
from app.api.v1.permissions import router as permission_router
from app.api.v1.menus import router as menu_router
from app.api.v1.workspaces import router as workspace_router


# 创建v1版本路由
api_router = APIRouter(prefix="/v1")

# 注册子路由
api_router.include_router(auth_router)
api_router.include_router(tenant_router)
api_router.include_router(user_router)
api_router.include_router(role_router)
api_router.include_router(permission_router)
api_router.include_router(menu_router)
api_router.include_router(workspace_router)