/**
 * 状态过滤按钮组组件
 * 用于筛选全部/启用/禁用状态
 */

interface StatusFilterGroupProps {
  /** 当前选中值：'' | '1' | '0' */
  value: string;
  /** 值变更回调 */
  onChange: (value: string) => void;
  /** 按钮文字，默认 ['全部', '启用', '禁用'] */
  labels?: [string, string, string];
  /** 激活按钮颜色，默认 indigo */
  activeColor?: 'indigo' | 'cyan' | 'blue' | 'purple';
}

const ACTIVE_BG_MAP: Record<string, string> = {
  indigo: 'bg-indigo-500 dark:bg-[#818cf8]',
  cyan: 'bg-cyan-500 dark:bg-[#22d3ee]',
  blue: 'bg-blue-500 dark:bg-[#00d4ff]',
  purple: 'bg-purple-500 dark:bg-[#a855f7]',
};

export function StatusFilterGroup({ value, onChange, labels, activeColor }: StatusFilterGroupProps) {
  const [allLabel, enabledLabel, disabledLabel] = labels ?? ['全部', '启用', '禁用'];
  const activeBg = ACTIVE_BG_MAP[activeColor ?? 'indigo'];

  return (
    <div className="flex items-center gap-1 bg-gray-100 dark:bg-[#252540] rounded-lg p-1">
      <button
        onClick={() => onChange('')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition-all ${
          value === '' ? `${activeBg} text-white shadow-sm` : 'text-gray-500 dark:text-[#a0a0b0] hover:text-gray-700 dark:hover:text-[#d0d0e0]'
        }`}
      >
        {allLabel}
      </button>
      <button
        onClick={() => onChange('1')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition-all ${
          value === '1' ? 'bg-green-500 text-white shadow-sm' : 'text-gray-500 dark:text-[#a0a0b0] hover:text-gray-700 dark:hover:text-[#d0d0e0]'
        }`}
      >
        {enabledLabel}
      </button>
      <button
        onClick={() => onChange('0')}
        className={`px-3 py-1 rounded-md text-sm font-medium transition-all ${
          value === '0' ? 'bg-red-500 text-white shadow-sm' : 'text-gray-500 dark:text-[#a0a0b0] hover:text-gray-700 dark:hover:text-[#d0d0e0]'
        }`}
      >
        {disabledLabel}
      </button>
    </div>
  );
}