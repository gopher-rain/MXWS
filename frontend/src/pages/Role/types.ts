/**
 * 角色模块类型定义
 */

import { Role, RoleCreate, Permission } from '@/types';

// 模块名称映射
export const MODULE_NAMES: Record<string, string> = {
  tenant: '租户管理',
  user: '用户管理',
  role: '角色管理',
  workspace: '工作空间管理',
  ontology: '本体管理',
  system: '系统管理',
};

// 模块图标映射
export const MODULE_ICONS: Record<string, string> = {
  tenant: 'lucide:building-2',
  user: 'lucide:users',
  role: 'lucide:key',
  workspace: 'lucide:layout-grid',
  ontology: 'lucide:network',
  system: 'lucide:settings',
};

// 操作按钮 Props
export interface ActionButtonsProps {
  canEdit: boolean;
  canDelete: boolean;
  canConfigPermissions: boolean;
  onView: () => void;
  onEdit: () => void;
  onConfigPermissions: () => void;
  onDelete: () => void;
}

// 角色详情视图 Props
export interface RoleDetailViewProps {
  role: Role;
}

// 角色表单 Props
export interface RoleFormProps {
  mode: 'create' | 'edit';
  data: RoleCreate;
  onChange: (data: RoleCreate) => void;
  role?: Role | null;
}

// 权限复选框 Props
export interface PermissionCheckboxProps {
  permission: Permission;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

// 权限配置弹窗 Props
export interface PermissionConfigModalProps {
  isOpen: boolean;
  roleName: string;
  permissions: Permission[];
  selectedIds: string[];
  loading: boolean;
  onClose: () => void;
  onSubmit: () => void;
  onTogglePermission: (permId: string, checked: boolean) => void;
  onToggleModule: (module: string, checked: boolean) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
}