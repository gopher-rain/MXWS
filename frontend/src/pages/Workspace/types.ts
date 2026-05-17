/**
 * 工作空间模块类型定义
 */

import { Workspace, WorkspaceCreate, User } from '@/types';

// 操作按钮 Props
export interface ActionButtonsProps {
  canEdit: boolean;
  canDelete: boolean;
  canAssignUser: boolean;
  onView: () => void;
  onEdit: () => void;
  onAssignUsers: () => void;
  onDelete: () => void;
}

// 工作空间详情视图 Props
export interface WorkspaceDetailViewProps {
  workspace: Workspace;
}

// 工作空间表单 Props
export interface WorkspaceFormProps {
  mode: 'create' | 'edit';
  data: WorkspaceCreate;
  onChange: (data: WorkspaceCreate) => void;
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