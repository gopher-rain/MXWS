/**
 * 用户模块类型定义
 */

import { User, UserCreate, UserTenantInfo } from '@/types';

// 状态标签 Props
export interface StatusTagProps {
  status: number;
}

// 租户角色标签 Props
export interface TenantRoleTagProps {
  tenant: UserTenantInfo;
}

// 操作按钮 Props
export interface ActionButtonsProps {
  user: User;
  canEdit: boolean;
  canDelete: boolean;
  canResetPassword: boolean;
  onView: () => void;
  onEdit: () => void;
  onResetPassword: () => void;
  onDelete: () => void;
}

// 用户详情视图 Props
export interface UserDetailViewProps {
  user: User;
  resetPasswordResult?: string;
}

// 用户表单 Props
export interface UserFormProps {
  data: UserCreate;
  onChange: (data: UserCreate) => void;
}

// 用户分配穿梭框 Props
export interface UserAssignTransferBoxProps {
  availableUsers: User[];
  assignedUsers: User[];
  leftSelectedIds: string[];
  rightSelectedIds: string[];
  onLeftSelectedChange: (ids: string[]) => void;
  onRightSelectedChange: (ids: string[]) => void;
  onMoveToRight: () => void;
  onMoveToLeft: () => void;
  onMoveAllToRight: () => void;
  onMoveAllToLeft: () => void;
}