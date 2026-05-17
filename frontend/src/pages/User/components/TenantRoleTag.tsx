/**
 * 租户角色标签组件
 */

import { TenantRoleTagProps } from '../types';

export function TenantRoleTag({ tenant }: TenantRoleTagProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs ${tenant.role_name ? 'bg-purple-100 text-purple-700 dark:bg-[rgba(168,85,247,0.2)] dark:text-[#a855f7]' : 'bg-gray-100 text-gray-400 dark:bg-[#252540] dark:text-[#606080]'}`}>
      {tenant.role_name || '未分配角色'}
    </span>
  );
}