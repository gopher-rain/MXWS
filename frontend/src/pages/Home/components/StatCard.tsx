/**
 * 统计卡片组件
 * 用于展示各类统计数据
 */

import { Card } from '@heroui/react';
import { Icon } from '@iconify/react';

interface StatCardProps {
  label: string;
  value: number | string;
  icon: string;
  iconBgClass: string;
  iconColorClass: string;
}

export function StatCard({ label, value, icon, iconBgClass, iconColorClass }: StatCardProps) {
  return (
    <Card className="border border-gray-100 dark:border-[#3a3a5a] bg-white dark:bg-[#151528] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)] hover:shadow-md transition-shadow">
      <Card.Content className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-500 dark:text-[#9090a0] text-sm mb-1">{label}</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-[#f0f0f5]">{value}</p>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBgClass}`}>
            <Icon icon={icon} width={24} className={iconColorClass} />
          </div>
        </div>
      </Card.Content>
    </Card>
  );
}