/**
 * 信息展示字段组件
 * 用于详情页面展示静态信息
 */

import { useId } from 'react';

interface InfoFieldProps {
  label: string;
  value?: string;
  /** 自定义内容渲染 */
  children?: React.ReactNode;
  /** 栅格跨度 */
  colSpan?: string;
  /** 值文字颜色类名 */
  valueClass?: string;
}

export function InfoField({ label, value, children, colSpan, valueClass }: InfoFieldProps) {
  const id = useId();
  const resolvedValueClass = valueClass ?? 'text-gray-900 dark:text-[#f0f0f5]';

  return (
    <div className={`bg-gray-50 dark:bg-[#1a1a2e] dark:border dark:border-[#3a3a5a] rounded-lg p-3 ${colSpan ?? ''}`}>
      <label htmlFor={id} className="text-xs text-gray-500 dark:text-[#9090a0]">{label}</label>
      {children ?? (
        <p id={id} className={`${resolvedValueClass} mt-1`}>{value ?? '-'}</p>
      )}
    </div>
  );
}