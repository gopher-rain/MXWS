/**
 * 角色表单组件
 */

import { FormField } from '@/components/common';
import { RoleFormProps } from '../types';

export function RoleForm({ mode, data, onChange, role }: RoleFormProps) {
  return (
    <div className="space-y-3">
      <FormField
        label="角色名称"
        required
        placeholder="请输入角色名称"
        value={data.name}
        onChange={(v) => onChange({ ...data, name: v })}
        focusColor="purple"
      />
      {mode === 'edit' && role && (
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-[#a0a0b0] mb-1.5">角色编码</label>
          <input
            value={role.code}
            disabled
            className="w-full px-3 py-2 bg-gray-100 dark:bg-[#252540] border border-gray-200 dark:border-[#3a3a5a] rounded-lg text-sm text-gray-500 dark:text-[#606080]"
          />
        </div>
      )}
      <FormField
        label="描述"
        placeholder="请输入角色描述（可选）"
        value={data.description || ''}
        onChange={(v) => onChange({ ...data, description: v })}
        multiline
        focusColor="purple"
      />
    </div>
  );
}