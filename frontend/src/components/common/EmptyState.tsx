/**
 * 空状态组件
 * 当列表无数据时展示
 */

import { Icon } from '@iconify/react';

interface EmptyStateProps {
  /** 图标名称 */
  icon?: string;
  /** 提示文字 */
  message?: string;
}

export function EmptyState({ icon, message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-gray-500 dark:text-[#606080]">
      <Icon icon={icon ?? 'lucide:inbox'} width={32} className="mb-2 text-gray-300 dark:text-[#3a3a5a]" />
      <p className="text-sm">{message ?? '暂无数据'}</p>
    </div>
  );
}