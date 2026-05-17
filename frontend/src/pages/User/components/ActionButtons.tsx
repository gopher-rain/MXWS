/**
 * 用户操作按钮组件
 */

import { Icon } from '@iconify/react';
import { ActionButtonsProps } from '../types';

export function ActionButtons({ user, canEdit, canDelete, canResetPassword, onView, onEdit, onResetPassword, onDelete }: ActionButtonsProps) {
  const isAdmin = user.username === 'admin';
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
      {canResetPassword && (
        <button
          title="重置密码"
          onClick={onResetPassword}
          className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#252540] transition-colors"
        >
          <Icon icon="lucide:key-round" width={16} className="text-gray-500 dark:text-[#818cf8] hover:text-gray-700 dark:hover:text-[#00d4ff]" />
        </button>
      )}
      {canDelete && (
        <button
          title={isAdmin ? '系统管理员不能删除' : '删除'}
          onClick={onDelete}
          disabled={isAdmin}
          className={`p-1.5 rounded-lg transition-colors ${isAdmin ? 'bg-gray-50 dark:bg-[#252540] cursor-not-allowed' : 'hover:bg-red-50 dark:hover:bg-[rgba(248,113,113,0.1)]'}`}
        >
          <Icon icon="lucide:trash-2" width={16} className={isAdmin ? 'text-gray-300 dark:text-[#606080]' : 'text-red-500 dark:text-[#f87171]'} />
        </button>
      )}
    </div>
  );
}