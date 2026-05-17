/**
 * 用户状态标签组件
 */

import { StatusTagProps } from '../types';

export function StatusTag({ status }: StatusTagProps) {
  const isEnable = status === 1;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${isEnable ? 'bg-green-100 text-green-700 dark:bg-[rgba(52,211,153,0.2)] dark:text-[#34d399]' : 'bg-red-100 text-red-700 dark:bg-[rgba(248,113,113,0.2)] dark:text-[#f87171]'}`}>
      {isEnable ? '启用' : '禁用'}
    </span>
  );
}