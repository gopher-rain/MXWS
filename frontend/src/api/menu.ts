/**
 * 菜单相关API
 */

import { request } from '@/api/request';

// 菜单类型定义
export interface Menu {
  id: string;
  name: string;
  code: string;
  path: string;
  icon: string | null;
  sort: number;
  parent_id: string | null;
  status: number;
  created_at: string;
  updated_at: string;
}

export interface TenantMenu {
  menu_id: string;
  menu_name: string;
  menu_code: string;
  menu_path: string;
  menu_icon: string | null;
  menu_sort: number;
  status: number;
}

// 获取菜单列表
export function getMenuList(status?: number) {
  return request.get<{ items: Menu[]; total: number }>('/menus', { params: { status } });
}

// 获取租户的菜单列表
export function getTenantMenus(tenantId: string) {
  return request.get<TenantMenu[]>(`/menus/tenant/${tenantId}`);
}

// 为租户分配菜单
export function assignTenantMenus(tenantId: string, menuIds: string[]) {
  return request.put(`/menus/tenant/${tenantId}`, { menu_ids: menuIds });
}