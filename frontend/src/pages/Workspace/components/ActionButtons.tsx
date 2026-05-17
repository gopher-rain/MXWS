/**
 * 工作空间操作按钮组件
 */

import { Icon } from '@iconify/react';
import { ActionButtonsProps } from '../types';

export function ActionButtons({ canEdit, canDelete, canAssignUser, onView, onEdit, onAssignUsers, onDelete }: ActionButtonsProps) {
  return (
    <div className="flex items-center gap-1">
      <button
        title="查看详情"
        onClick={onView}
        className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#252540] transition-colors"
      >
        <Icon icon="lucide:eye" width={16} className="text-gray-500 dark:text-[#818cf8] hover:text-gray-700 dark:hover:text-[#00d4ff]" />
      </button>
      {canEdit && (
        <button
          title="编辑"
          onClick={onEdit}
          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#252540] transition-colors"
        >
          <Icon icon="lucide:edit" width={16} className="text-gray-500 dark:text-[#818cf8] hover:text-gray-700 dark:hover:text-[#00d4ff]" />
        </button>
      )}
      {canAssignUser && (
        <button
          title="分配用户"
          onClick={onAssignUsers}
          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#252540] transition-colors"
        >
          <Icon icon="lucide:users" width={16} className="text-gray-500 dark:text-[#818cf8] hover:text-gray-700 dark:hover:text-[#00d4ff]" />
        </button>
      )}
      {canDelete && (
        <button
          title="删除"
          onClick={onDelete}
          className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-[rgba(248,113,113,0.1)] transition-colors"
        >
          <Icon icon="lucide:trash-2" width={16} className="text-red-500 dark:text-[#f87171]" />
        </button>
      )}
    </div>
  );
}