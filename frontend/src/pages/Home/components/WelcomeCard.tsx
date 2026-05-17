/**
 * 欢迎卡片组件
 * 首页顶部展示用户欢迎信息
 */

import { useTranslation } from 'react-i18next';
import { Card } from '@heroui/react';
import { Icon } from '@iconify/react';

interface WelcomeCardProps {
  userName: string;
}

export function WelcomeCard({ userName }: WelcomeCardProps) {
  const { t } = useTranslation('home');

  return (
    <Card className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 dark:from-[#1a1a3e] dark:via-[#252560] dark:to-[#3a3a8a] shadow-lg dark:shadow-[0_0_40px_rgba(99,102,241,0.15)] overflow-hidden mb-6">
      <Card.Content className="p-6 relative">
        {/* 背景装饰 */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 dark:bg-cyan-500/20 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-1/4 w-24 h-24 bg-white/5 dark:bg-indigo-500/15 rounded-full translate-y-1/2" />

        <div className="relative flex items-center gap-6">
          <div className="w-14 h-14 bg-white/20 dark:bg-[rgba(0,212,255,0.2)] dark:border dark:border-[#00d4ff]/30 rounded-xl flex items-center justify-center">
            <Icon icon="lucide:sparkles" width={28} className="text-white dark:text-[#00d4ff]" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-white dark:text-[#00d4ff] dark:drop-shadow-[0_0_10px_rgba(0,212,255,0.5)]">
              {t('welcome', { name: userName })}
            </h1>
            <p className="text-blue-100 dark:text-[#818cf8] mt-1 text-sm">
              {t('platformDesc')}
            </p>
          </div>
          <div className="hidden md:flex items-center gap-4 text-white/80 dark:text-[#d0d0e0]">
            <div className="flex items-center gap-2">
              <Icon icon="lucide:calendar" width={16} />
              <span className="text-sm">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </Card.Content>
    </Card>
  );
}