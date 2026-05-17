/**
 * 表单字段组件
 */

import { FormFieldProps } from '../types';

export function FormField({ label, required, placeholder, value, onChange, type }: FormFieldProps) {
  const inputClass = "w-full px-3 py-2 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-lg text-sm text-gray-900 dark:text-[#f0f0f5] focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-[#f97316] focus:bg-white dark:focus:bg-[#252540] transition-all";
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-[#a0a0b0] mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type || 'text'}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    </div>
  );
}