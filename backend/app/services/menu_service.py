"""
菜单服务

提供菜单CRUD业务逻辑
"""

from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, delete, func
import uuid

from app.models.menu import Menu
from app.models.tenant_menu import TenantMenu


class MenuService:
    """菜单服务类"""

    async def get_list(
        self,
        db: AsyncSession,
        status: Optional[int] = None,
    ) -> List[Menu]:
        """获取菜单列表"""
        conditions = [Menu.is_deleted == False]
        if status is not None:
            conditions.append(Menu.status == status)

        result = await db.execute(
            select(Menu)
            .where(and_(*conditions))
            .order_by(Menu.sort.asc(), Menu.created_at.asc())
        )
        return list(result.scalars().all())

    async def get_by_id(self, db: AsyncSession, menu_id: str) -> Optional[Menu]:
        """根据ID获取菜单"""
        result = await db.execute(
            select(Menu).where(and_(Menu.id == menu_id, Menu.is_deleted == False))
        )
        return result.scalar_one_or_none()

    async def get_by_code(self, db: AsyncSession, code: str) -> Optional[Menu]:
        """根据编码获取菜单"""
        result = await db.execute(
            select(Menu).where(and_(Menu.code == code, Menu.is_deleted == False))
        )
        return result.scalar_one_or_none()

    async def create(self, db: AsyncSession, data: dict) -> Menu:
        """创建菜单"""
        # 检查编码是否已存在
        existing = await self.get_by_code(db, data["code"])
        if existing:
            raise ValueError(f"菜单编码 {data['code']} 已存在")

        menu = Menu(
            id=str(uuid.uuid4()),
            **data,
        )
        db.add(menu)
        await db.commit()
        await db.refresh(menu)
        return menu

    async def update(self, db: AsyncSession, menu_id: str, data: dict) -> Menu:
        """更新菜单"""
        menu = await self.get_by_id(db, menu_id)
        if menu is None:
            raise ValueError("菜单不存在")

        # 如果更新编码，检查是否与其他菜单冲突
        if "code" in data and data["code"] != menu.code:
            existing = await self.get_by_code(db, data["code"])
            if existing:
                raise ValueError(f"菜单编码 {data['code']} 已存在")

        for key, value in data.items():
            if value is not None and hasattr(menu, key):
                setattr(menu, key, value)

        await db.commit()
        await db.refresh(menu)
        return menu

    async def delete(self, db: AsyncSession, menu_id: str) -> None:
        """删除菜单（软删除）"""
        menu = await self.get_by_id(db, menu_id)
        if menu is None:
            raise ValueError("菜单不存在")

        menu.is_deleted = True
        await db.commit()

    async def get_tenant_menus(self, db: AsyncSession, tenant_id: str) -> List[dict]:
        """获取租户的菜单列表"""
        result = await db.execute(
            select(Menu, TenantMenu.status)
            .join(TenantMenu, Menu.id == TenantMenu.menu_id)
            .where(
                and_(
                    TenantMenu.tenant_id == tenant_id,
                    Menu.is_deleted == False,
                    Menu.status == 1,
                )
            )
            .order_by(Menu.sort.asc())
        )
        return [
            {
                "menu_id": menu.id,
                "menu_name": menu.name,
                "menu_code": menu.code,
                "menu_path": menu.path,
                "menu_icon": menu.icon,
                "menu_sort": menu.sort,
                "status": status,
            }
            for menu, status in result.all()
        ]

    async def assign_menus(self, db: AsyncSession, tenant_id: str, menu_ids: List[str]) -> None:
        """为租户分配菜单"""
        # 验证菜单是否存在
        for menu_id in menu_ids:
            menu = await self.get_by_id(db, menu_id)
            if menu is None:
                raise ValueError(f"菜单 {menu_id} 不存在")
            if menu.status == 0:
                raise ValueError(f"菜单 {menu.name} 已禁用")

        # 删除租户现有的菜单关联
        await db.execute(
            delete(TenantMenu).where(TenantMenu.tenant_id == tenant_id)
        )
        await db.flush()

        # 添加新的菜单关联
        for menu_id in menu_ids:
            tenant_menu = TenantMenu(
                id=str(uuid.uuid4()),
                tenant_id=tenant_id,
                menu_id=menu_id,
                status=1,
            )
            db.add(tenant_menu)

        await db.commit()


menu_service = MenuService()