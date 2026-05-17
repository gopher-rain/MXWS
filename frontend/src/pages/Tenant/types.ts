/**
 * 租户模块类型定义
 */

import { Tenant, TenantCreate, TenantUser, Role, User } from '@/types';
import { Menu, TenantMenu } from '@/api/menu';

// 租户详情视图 Props
export interface TenantDetailViewProps {
  tenant: Tenant;
  users: TenantUser[];
  menus: TenantMenu[];
}

// 用户穿梭框 Props
export interface TransferItem {
  id: string;
  name: string;
  role?: string | null;
}

export interface UserTransferBoxProps {
  allItems: TransferItem[];
  selectedIds: string[];
  onSelectedChange: (ids: string[]) => void;
  roles: Role[];
  userRoles: Record<string, string | null>;
  onRoleChange: (userId: string, roleId: string | null) => void;
  defaultRoleId: string | null;
}

// 租户表单 Props
export interface TenantFormProps {
  mode: 'create' | 'edit';
  formData: TenantCreate;
  onChange: (data: TenantCreate) => void;
}

// 操作按钮 Props
export interface ActionButtonsProps {
  onView: () => void;
  onEdit: () => void;
  onConfig: () => void;
  onDelete: () => void;
  isSuperAdmin: boolean;
}

// 菜单权限面板 Props
export interface MenuPermissionPanelProps {
  menus: Menu[];
  selectedIds: string[];
  onToggle: (menuId: string, checked: boolean) => void;
}

// 租户配置弹窗数据
export interface TenantConfigData {
  allUsers: User[];
  tenantUserIds: string[];
  userRoles: Record<string, string | null>;
  tenantRoles: Role[];
  allMenus: Menu[];
  selectedMenuIds: string[];
}

// 租户详情数据
export interface TenantDetailData {
  users: TenantUser[];
  menus: TenantMenu[];
}