/**
 * 菜单权限面板组件
 */

import { Icon } from '@iconify/react';
import { MenuPermissionPanelProps } from '../types';

export function MenuPermissionPanel({ menus, selectedIds, onToggle }: MenuPermissionPanelProps) {
  return (
    <div className="space-y-2">
      {menus.map((menu) => {
        const checked = selectedIds.includes(menu.id);
        return (
          <label
            key={menu.id}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-all ${
              checked
                ? 'bg-blue-100 border-blue-300 text-blue-700 dark:bg-[rgba(0,212,255,0.2)] dark:border-[rgba(0,212,255,0.5)] dark:text-[#00d4ff]'
                : 'bg-white dark:bg-[#1a1a2e] border-gray-200 dark:border-[#3a3a5a] hover:bg-gray-50 dark:hover:bg-[#252540]'
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => onToggle(menu.id, e.target.checked)}
              className="w-4 h-4 rounded border-gray-300 dark:border-[#3a3a5a]"
            />
            {menu.icon && (
              <Icon
                icon={menu.icon}
                width={16}
                className={checked ? 'text-blue-700 dark:text-[#00d4ff]' : 'text-gray-500 dark:text-[#818cf8]'}
              />
            )}
            <span className="text-sm dark:text-[#d0d0e0]">{menu.name}</span>
          </label>
        );
      })}
    </div>
  );
}