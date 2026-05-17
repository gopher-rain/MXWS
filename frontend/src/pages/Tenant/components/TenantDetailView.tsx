/**
 * 租户详情视图组件
 */

import { Tabs } from '@heroui/react';
import { Icon } from '@iconify/react';
import { InfoField, EmptyState } from '@/components/common';
import { TenantDetailViewProps } from '../types';

export function TenantDetailView({ tenant, users, menus }: TenantDetailViewProps) {
  return (
    <Tabs defaultSelectedKey="basic">
      <Tabs.ListContainer>
        <Tabs.List aria-label="租户详情" className="gap-4">
          <Tabs.Tab id="basic">基本信息<Tabs.Indicator /></Tabs.Tab>
          <Tabs.Tab id="users">用户管理<Tabs.Indicator /></Tabs.Tab>
          <Tabs.Tab id="menus">菜单权限<Tabs.Indicator /></Tabs.Tab>
        </Tabs.List>
      </Tabs.ListContainer>
      <Tabs.Panel id="basic" className="pt-4">
        <div className="grid grid-cols-2 gap-3">
          <InfoField label="租户名称" value={tenant.name} />
          <InfoField label="租户编码" value={tenant.code} />
          <InfoField label="状态">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${tenant.status === 1 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
              {tenant.status === 1 ? '启用' : '禁用'}
            </span>
          </InfoField>
          <InfoField label="用户配额" value={`${tenant.current_users}/${tenant.max_users}`} />
          <InfoField label="描述" value={tenant.description || '-'} colSpan="col-span-2" />
          <InfoField label="创建时间" value={new Date(tenant.created_at).toLocaleString()} colSpan="col-span-2" />
        </div>
      </Tabs.Panel>
      <Tabs.Panel id="users" className="pt-4">
        {users.length === 0 ? (
          <EmptyState message="暂无用户" />
        ) : (
          <div className="space-y-2">
            {users.map((user) => (
              <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#1a1a2e] dark:border dark:border-[#3a3a5a] rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 dark:from-cyan-500 dark:to-blue-600 flex items-center justify-center text-white text-sm font-medium">
                    {user.real_name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{user.real_name}</span>
                    <span className="text-xs text-gray-500 dark:text-[#9090a0] ml-2">{user.username}</span>
                  </div>
                </div>
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs ${user.status === 1 ? 'bg-green-100 text-green-700 dark:bg-[rgba(52,211,153,0.2)] dark:text-[#34d399]' : 'bg-red-100 text-red-700 dark:bg-[rgba(248,113,113,0.2)] dark:text-[#f87171]'}`}>
                  {user.status === 1 ? '启用' : '禁用'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Tabs.Panel>
      <Tabs.Panel id="menus" className="pt-4">
        {menus.length === 0 ? (
          <EmptyState message="暂无菜单权限" />
        ) : (
          <div className="space-y-2">
            {menus.map((menu) => (
              <div key={menu.menu_id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-[#1a1a2e] dark:border dark:border-[#3a3a5a] rounded-lg">
                {menu.menu_icon && <Icon icon={menu.menu_icon} width={18} className="text-gray-500 dark:text-[#818cf8]" />}
                <span className="text-sm text-gray-700 dark:text-[#d0d0e0]">{menu.menu_name}</span>
                <span className="text-xs text-gray-400 dark:text-[#606080]">({menu.menu_path})</span>
              </div>
            ))}
          </div>
        )}
      </Tabs.Panel>
    </Tabs>
  );
}