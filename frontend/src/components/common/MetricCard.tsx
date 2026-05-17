/**
 * 统计卡片组件
 * 用于展示统计数据（数量、指标等）
 */

import { Card } from '@heroui/react';
import { Icon } from '@iconify/react';

interface MetricCardProps {
  label: string;
  value: number | string;
  icon: string;
  /** 图标背景色类名，如 'bg-blue-100' */
  iconBgColor: string;
  /** 图标颜色类名，如 'text-blue-600' */
  iconColor: string;
  /** 数值颜色类名，默认 'text-gray-900' */
  valueColor?: string;
}

export function MetricCard({ label, value, icon, iconBgColor, iconColor, valueColor }: MetricCardProps) {
  const resolvedValueColor = valueColor ?? 'text-gray-900';
  const darkBgColor = iconBgColor.replace('bg-', '').split('-')[0];
  const darkIconBgMap: Record<string, string> = {
    blue: 'dark:bg-[rgba(0,212,255,0.15)]',
    cyan: 'dark:bg-[rgba(34,211,238,0.15)]',
    green: 'dark:bg-[rgba(52,211,153,0.15)]',
    indigo: 'dark:bg-[rgba(129,140,248,0.15)]',
    red: 'dark:bg-[rgba(248,113,113,0.15)]',
    purple: 'dark:bg-[rgba(168,85,247,0.15)]',
    orange: 'dark:bg-[rgba(249,115,22,0.15)]',
  };
  const darkIconBg = darkIconBgMap[darkBgColor] ?? 'dark:bg-[rgba(99,102,241,0.15)]';

  return (
    <Card className="bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)]">
      <Card.Content className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-500 dark:text-[#9090a0] text-sm">{label}</p>
            <p className={`text-2xl font-bold mt-1 dark:text-[#f0f0f5] ${resolvedValueColor}`}>{value}</p>
          </div>
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconBgColor} ${darkIconBg}`}>
            <Icon icon={icon} width={20} className={`${iconColor}`} />
          </div>
        </div>
      </Card.Content>
    </Card>
  );
}