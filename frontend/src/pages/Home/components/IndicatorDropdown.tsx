/**
 * Header 右侧指示器下拉组件
 * 用于租户和工作空间切换
 */

import { Dropdown } from '@heroui/react';
import { Icon } from '@iconify/react';

interface IndicatorItem {
  id: string;
  name: string;
}

interface IndicatorDropdownProps {
  icon: string;
  iconColorClass: string;
  label: string;
  items: IndicatorItem[];
  currentId: string | null;
  onSelect: (id: string) => void;
  selectedBgClass?: string;
  selectedColorClass?: string;
}

export function IndicatorDropdown({
  icon,
  iconColorClass,
  label,
  items,
  currentId,
  onSelect,
  selectedBgClass = 'bg-blue-50 dark:bg-[rgba(0,212,255,0.15)]',
  selectedColorClass = 'text-blue-600 dark:text-[#00d4ff]',
}: IndicatorDropdownProps) {
  return (
    <Dropdown>
      <Dropdown.Trigger>
        <div className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-[#252540] px-3 py-2 rounded-lg transition-colors">
          <Icon icon={icon} width={16} className={`text-gray-500 ${iconColorClass}`} />
          <span className="text-gray-700 dark:text-[#d0d0e0] text-sm">{label}</span>
          <Icon icon="lucide:chevron-down" width={14} className="text-gray-400 dark:text-[#5a5a7a]" />
        </div>
      </Dropdown.Trigger>
      <Dropdown.Popover>
        <Dropdown.Menu>
          {items.map((item) => (
            <Dropdown.Item
              key={item.id}
              onPress={() => onSelect(item.id)}
              className={item.id === currentId ? selectedBgClass : ''}
            >
              <div className="flex items-center gap-2">
                {item.id === currentId && (
                  <Icon icon="lucide:check" width={14} className={selectedColorClass} />
                )}
                <span className={item.id === currentId ? `${selectedColorClass} font-medium` : 'text-gray-700 dark:text-[#d0d0e0]'}>
                  {item.name}
                </span>
              </div>
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}

/**
 * 静态指示器（无下拉）
 */
export function IndicatorStatic({
  icon,
  iconColorClass,
  label,
}: {
  icon: string;
  iconColorClass: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-[#1a1a2e] dark:border dark:border-[#3a3a5a]">
      <Icon icon={icon} width={16} className={`text-gray-500 ${iconColorClass}`} />
      <span className="text-gray-700 dark:text-[#d0d0e0] text-sm">{label}</span>
    </div>
  );
}