/**
 * 角色详情视图组件
 */

import { Icon } from '@iconify/react';
import { InfoField } from '@/components/common';
import { RoleDetailViewProps } from '../types';

export function RoleDetailView({ role }: RoleDetailViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 dark:from-purple-500 dark:to-indigo-600 flex items-center justify-center text-white">
          <Icon icon="lucide:key" width={24} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">{role.name}</h3>
          <p className="text-gray-500 dark:text-[#9090a0] text-sm">{role.code}</p>
        </div>
        <div className="ml-auto">
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${role.status === 1 ? 'bg-green-100 text-green-700 dark:bg-[rgba(52,211,153,0.2)] dark:text-[#34d399]' : 'bg-red-100 text-red-700 dark:bg-[rgba(248,113,113,0.2)] dark:text-[#f87171]'}`}>
            {role.status === 1 ? '启用' : '禁用'}
          </span>
        </div>
      </div>
      <InfoField label="创建时间" value={new Date(role.created_at).toLocaleString()} />
      <InfoField label="描述" value={role.description} />
    </div>
  );
}