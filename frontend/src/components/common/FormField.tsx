/**
 * 表单字段组件
 * 统一的表单输入框样式
 */

import { useId } from 'react';

interface FormFieldProps {
  label: string;
  required?: boolean;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  hint?: string;
  type?: 'text' | 'email' | 'password' | 'tel';
  multiline?: boolean;
  rows?: number;
  /** 自定义 focus ring 颜色，默认 indigo */
  focusColor?: 'indigo' | 'cyan' | 'purple' | 'orange' | 'red';
}

const INPUT_BASE_CLASS = 'w-full px-3 py-2 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-lg text-sm text-gray-900 dark:text-[#f0f0f5] focus:outline-none focus:bg-white dark:focus:bg-[#252540] disabled:bg-gray-100 dark:disabled:bg-[#252540] disabled:text-gray-500 dark:disabled:text-[#606080] transition-all';

const FOCUS_RING_MAP: Record<string, string> = {
  indigo: 'focus:ring-2 focus:ring-indigo-500 dark:focus:ring-[#818cf8]',
  cyan: 'focus:ring-2 focus:ring-cyan-500 dark:focus:ring-[#22d3ee]',
  purple: 'focus:ring-2 focus:ring-purple-500 dark:focus:ring-[#a855f7]',
  orange: 'focus:ring-2 focus:ring-orange-500 dark:focus:ring-[#f97316]',
  red: 'focus:ring-2 focus:ring-red-500 dark:focus:ring-[#f87171]',
};

export function FormField({ label, required, placeholder, value, onChange, disabled, hint, type, multiline, rows = 3, focusColor }: FormFieldProps) {
  const id = useId();
  const focusRing = FOCUS_RING_MAP[focusColor ?? 'indigo'];
  const inputClass = `${INPUT_BASE_CLASS} ${focusRing}`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 dark:text-[#a0a0b0] mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {multiline ? (
        <textarea
          id={id}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={rows}
          className={`${inputClass} resize-none`}
        />
      ) : (
        <input
          id={id}
          type={type ?? 'text'}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className={inputClass}
        />
      )}
      {hint && <p className="text-xs text-gray-500 dark:text-[#9090a0] mt-1">{hint}</p>}
    </div>
  );
}