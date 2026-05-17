/**
 * 搜索输入框组件
 * 可展开的搜索框，带图标
 */

import { Icon } from '@iconify/react';
import { useRef } from 'react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  onBlur?: () => void;
  placeholder?: string;
  /** 是否可展开，默认 true */
  expandable?: boolean;
  /** 展开后的宽度类名 */
  expandedWidth?: string;
  /** 默认宽度类名 */
  defaultWidth?: string;
}

export function SearchInput({ value, onChange, onKeyDown, onBlur, placeholder, expandable = true, expandedWidth = 'w-[21rem]', defaultWidth = 'w-48' }: SearchInputProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className={`relative transition-all duration-200 ${expandable ? 'focus-within:' + expandedWidth : ''} ${expandable ? defaultWidth : 'w-full'}`}
    >
      <Icon icon="lucide:search" width={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-[#5a5a7a]" />
      <input
        placeholder={placeholder ?? '请输入关键词...'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={onBlur}
        className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-lg text-sm text-gray-900 dark:text-[#f0f0f5] focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:focus:ring-[#818cf8] focus:bg-white dark:focus:bg-[#252540] transition-all"
      />
    </div>
  );
}