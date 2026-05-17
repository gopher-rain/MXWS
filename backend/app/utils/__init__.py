"""
工具模块
"""

from app.utils.tenant_generator import (
    generate_tenant_code,
    generate_admin_username,
    generate_admin_real_name,
    generate_admin_email,
    generate_initial_password,
)

__all__ = [
    "generate_tenant_code",
    "generate_admin_username",
    "generate_admin_real_name",
    "generate_admin_email",
    "generate_initial_password",
]