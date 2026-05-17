/**
 * 用户表单组件
 */

import { FormField } from '@/components/common';
import { UserFormProps } from '../types';

export function UserForm({ data, onChange }: UserFormProps) {
  return (
    <div className="space-y-3">
      <FormField
        label="用户名"
        required
        placeholder="请输入用户名"
        value={data.username}
        onChange={(v) => onChange({ ...data, username: v })}
        focusColor="cyan"
      />
      <FormField
        label="用户编号"
        required
        placeholder="请输入用户编号"
        value={data.user_no}
        onChange={(v) => onChange({ ...data, user_no: v })}
        focusColor="cyan"
      />
      <FormField
        label="姓名"
        required
        placeholder="请输入姓名"
        value={data.real_name}
        onChange={(v) => onChange({ ...data, real_name: v })}
        focusColor="cyan"
      />
      <FormField
        label="邮箱"
        required
        type="email"
        placeholder="请输入邮箱"
        value={data.email}
        onChange={(v) => onChange({ ...data, email: v })}
        focusColor="cyan"
      />
      <FormField
        label="手机号"
        required
        placeholder="请输入手机号"
        value={data.phone}
        onChange={(v) => onChange({ ...data, phone: v })}
        focusColor="cyan"
      />
    </div>
  );
}