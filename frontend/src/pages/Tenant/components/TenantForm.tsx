/**
 * 租户表单组件
 */

import { FormField } from '@/components/common';
import { TenantFormProps } from '../types';

export function TenantForm({ mode, formData, onChange }: TenantFormProps) {
  return (
    <div className="space-y-3">
      <FormField
        label="租户名称"
        required
        placeholder="请输入租户名称"
        value={formData.name}
        onChange={(v) => onChange({ ...formData, name: v })}
        disabled={mode === 'edit'}
      />
      <FormField
        label="租户描述"
        placeholder="请输入租户描述（可选）"
        value={formData.description || ''}
        onChange={(v) => onChange({ ...formData, description: v })}
        multiline
      />
    </div>
  );
}