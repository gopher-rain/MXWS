/**
 * 工作空间详情视图组件
 */

import { Icon } from '@iconify/react';
import { InfoField } from '@/components/common';
import { WorkspaceDetailViewProps } from '../types';

export function WorkspaceDetailView({ workspace }: WorkspaceDetailViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-teal-500 dark:from-emerald-500 dark:to-teal-600 flex items-center justify-center text-white">
          <Icon icon="lucide:layout-grid" width={24} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">{workspace.name}</h3>
          <p className="text-gray-500 dark:text-[#9090a0] text-sm">{workspace.code}</p>
        </div>
      </div>
      <InfoField label="描述" value={workspace.description} />
      <InfoField label="状态" value={workspace.status === 1 ? '启用' : '禁用'} />
      <InfoField label="用户数" value={`${workspace.user_count} 人`} />
      <InfoField label="创建时间" value={new Date(workspace.created_at).toLocaleString()} />
    </div>
  );
}