/**
 * 权限复选框组件
 */

import { PermissionCheckboxProps } from '../types';

export function PermissionCheckbox({ permission, checked, onChange }: PermissionCheckboxProps) {
  return (
    <label className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border cursor-pointer transition-all ${checked ? 'bg-blue-100 border-blue-300 text-blue-700 dark:bg-[rgba(0,212,255,0.2)] dark:border-[rgba(0,212,255,0.5)] dark:text-[#00d4ff]' : 'bg-white dark:bg-[#1a1a2e] border-gray-200 dark:border-[#3a3a5a] hover:bg-gray-50 dark:hover:bg-[#252540]'}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded border-gray-300 dark:border-[#3a3a5a]"
      />
      <span className="text-sm dark:text-[#d0d0e0]">{permission.name}</span>
    </label>
  );
}