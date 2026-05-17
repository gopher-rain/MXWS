/**
 * 设置卡片组件
 */

import { Card } from '@heroui/react';
import { Icon } from '@iconify/react';
import { SettingCardProps } from '../types';

export function SettingCard({ title, icon, iconColor, children }: SettingCardProps) {
  return (
    <Card className="bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)]">
      <Card.Header className="px-6 py-4 border-b border-gray-100 dark:border-[#3a3a5a]">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconColor}`}>
            <Icon icon={icon} width={20} className="text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">{title}</h3>
        </div>
      </Card.Header>
      <Card.Content className="px-6 py-4">
        {children}
      </Card.Content>
    </Card>
  );
}