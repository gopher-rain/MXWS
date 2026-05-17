/**
 * 用户详情视图组件
 */

import { Icon } from '@iconify/react';
import { InfoField } from '@/components/common';
import { UserDetailViewProps } from '../types';
import { StatusTag, TenantRoleTag } from '.';

export function UserDetailView({ user, resetPasswordResult }: UserDetailViewProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 dark:from-cyan-500 dark:to-blue-600 flex items-center justify-center text-white font-bold text-lg">
          {user.real_name?.charAt(0) || 'U'}
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">{user.real_name}</h3>
          <p className="text-gray-500 dark:text-[#9090a0] text-sm">{user.username}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <InfoField label="用户编号" value={user.user_no} />
        <InfoField label="邮箱" value={user.email} />
        <InfoField label="手机" value={user.phone} />
        <InfoField label="状态"><StatusTag status={user.status} /></InfoField>
        <InfoField label="创建时间" value={new Date(user.created_at).toLocaleString()} />
      </div>
      <InfoField label="所属租户">
        {user.tenants && user.tenants.length > 0 ? (
          <div className="space-y-2 mt-2">
            {user.tenants.map((t) => (
              <div key={t.tenant_id} className="bg-white dark:bg-[#1a1a2e] rounded-lg p-2 border border-gray-200 dark:border-[#3a3a5a]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-800 dark:text-[#d0d0e0]">{t.tenant_name}</span>
                  <TenantRoleTag tenant={t} />
                </div>
              </div>
            ))}
          </div>
        ) : <span className="text-gray-400 dark:text-[#606080]">-</span>}
      </InfoField>
      {resetPasswordResult && (
        <div className="bg-yellow-50 dark:bg-[rgba(249,115,22,0.1)] rounded-lg p-3 border border-yellow-200 dark:border-[rgba(249,115,22,0.3)]">
          <h4 className="text-orange-700 dark:text-[#fb923c] font-semibold mb-1 flex items-center gap-2">
            <Icon icon="lucide:key" width={16} />密码已重置
          </h4>
          <p className="text-gray-700 dark:text-[#d0d0e0] text-sm">
            新密码：<span className="text-red-600 dark:text-[#f87171] font-semibold">{resetPasswordResult}</span>
          </p>
          <p className="text-red-500 dark:text-[#f87171] text-xs mt-1 flex items-center gap-1">
            <Icon icon="lucide:alert-triangle" width={12} />请记录新密码，关闭后将无法再次查看
          </p>
        </div>
      )}
    </div>
  );
}