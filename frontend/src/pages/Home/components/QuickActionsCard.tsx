/**
 * 快捷操作卡片组件
 * 展示常用功能入口
 */

import { Card } from '@heroui/react';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

interface QuickActionItem {
  icon: string;
  labelKey: string;
  path: string;
  color: 'blue' | 'cyan' | 'purple' | 'indigo' | 'orange';
}

const QUICK_ACTIONS: QuickActionItem[] = [
  { icon: 'lucide:building-2', labelKey: 'menus.tenant', path: '/tenant/list', color: 'blue' },
  { icon: 'lucide:users', labelKey: 'menus.user', path: '/user/list', color: 'cyan' },
  { icon: 'lucide:key', labelKey: 'menus.role', path: '/role/list', color: 'purple' },
  { icon: 'lucide:layout-grid', labelKey: 'menus.workspace', path: '/workspace/list', color: 'indigo' },
  { icon: 'lucide:user-cog', labelKey: 'menus.profile', path: '/profile', color: 'orange' },
];

const COLOR_CLASSES = {
  blue: { bg: 'bg-blue-50 hover:bg-blue-100 dark:bg-[rgba(0,212,255,0.15)] dark:hover:bg-[rgba(0,212,255,0.25)]', icon: 'text-blue-600 dark:text-[#00d4ff]' },
  cyan: { bg: 'bg-cyan-50 hover:bg-cyan-100 dark:bg-[rgba(34,211,238,0.15)] dark:hover:bg-[rgba(34,211,238,0.25)]', icon: 'text-cyan-600 dark:text-[#22d3ee]' },
  purple: { bg: 'bg-purple-50 hover:bg-purple-100 dark:bg-[rgba(168,85,247,0.15)] dark:hover:bg-[rgba(168,85,247,0.25)]', icon: 'text-purple-600 dark:text-[#a855f7]' },
  indigo: { bg: 'bg-indigo-50 hover:bg-indigo-100 dark:bg-[rgba(129,140,248,0.15)] dark:hover:bg-[rgba(129,140,248,0.25)]', icon: 'text-indigo-600 dark:text-[#818cf8]' },
  orange: { bg: 'bg-orange-50 hover:bg-orange-100 dark:bg-[rgba(249,115,22,0.15)] dark:hover:bg-[rgba(249,115,22,0.25)]', icon: 'text-orange-600 dark:text-[#fb923c]' },
};

interface QuickActionsCardProps {
  items?: QuickActionItem[];
}

export function QuickActionsCard({ items = QUICK_ACTIONS }: QuickActionsCardProps) {
  const { t } = useTranslation('home');
  const navigate = useNavigate();

  return (
    <Card className="border border-gray-100 dark:border-[#3a3a5a] bg-white dark:bg-[#151528] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)] mb-6">
      <Card.Content className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5] mb-4 flex items-center gap-2">
          <Icon icon="lucide:zap" width={20} className="text-blue-600 dark:text-[#00d4ff]" />
          {t('quickActions')}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((action) => (
            <button
              key={action.path}
              onClick={() => navigate(action.path)}
              className={`group flex flex-col items-center gap-3 p-5 rounded-xl transition-all duration-200 ${COLOR_CLASSES[action.color].bg}`}
            >
              <div className={`transition-colors ${COLOR_CLASSES[action.color].icon}`}>
                <Icon icon={action.icon} width={28} />
              </div>
              <span className={`text-sm font-medium transition-colors ${COLOR_CLASSES[action.color].icon}`}>
                {t(action.labelKey)}
              </span>
            </button>
          ))}
        </div>
      </Card.Content>
    </Card>
  );
}