/**
 * 系统信息卡片组件
 * 展示平台技术栈和运行状态
 */

import { useTranslation } from 'react-i18next';
import { Card } from '@heroui/react';
import { Icon } from '@iconify/react';

const SYSTEM_INFO = [
  { labelKey: 'stats.version', value: 'V1.0.0' },
  { labelKey: 'stats.techStack', value: 'React 19 + HeroUI' },
  { labelKey: 'stats.database', value: 'PostgreSQL' },
  { labelKey: 'stats.status', valueKey: 'stats.running', icon: 'lucide:check-circle', colorClass: 'text-green-600 dark:text-[#34d399]' },
];

export function SystemInfoCard() {
  const { t } = useTranslation('home');

  return (
    <Card className="border border-gray-100 dark:border-[#3a3a5a] bg-white dark:bg-[#151528] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)]">
      <Card.Content className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5] mb-4 flex items-center gap-2">
          <Icon icon="lucide:info" width={20} className="text-gray-500 dark:text-[#818cf8]" />
          {t('systemInfo')}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          {SYSTEM_INFO.map((info) => (
            <div key={info.labelKey} className="bg-gray-50 dark:bg-[#1a1a2e] dark:border dark:border-[#3a3a5a] rounded-xl p-4">
              <p className="text-gray-500 dark:text-[#9090a0] mb-1">{t(info.labelKey)}</p>
              {info.icon ? (
                <p className={`${info.colorClass} font-medium flex items-center gap-1`}>
                  <Icon icon={info.icon} width={14} />
                  {t(info.valueKey!)}
                </p>
              ) : (
                <p className="text-gray-900 dark:text-[#f0f0f5] font-medium">{info.value}</p>
              )}
            </div>
          ))}
        </div>
      </Card.Content>
    </Card>
  );
}