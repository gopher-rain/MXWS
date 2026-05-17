/**
 * 工作空间表单组件
 */

import { FormField } from '@/components/common';
import { WorkspaceFormProps } from '../types';

export function WorkspaceForm({ mode, data, onChange }: WorkspaceFormProps) {
  return (
    <div className="space-y-4">
      <FormField
        label="名称"
        required
        placeholder="请输入工作空间名称"
        value={data.name}
        onChange={(v) => onChange({ ...data, name: v })}
        disabled={mode === 'edit'}
        hint={mode === 'edit' ? '名称不可修改' : ''}
      />
      <FormField
        label="描述"
        placeholder="请输入工作空间描述"
        value={data.description || ''}
        onChange={(v) => onChange({ ...data, description: v })}
        multiline
      />
    </div>
  );
}