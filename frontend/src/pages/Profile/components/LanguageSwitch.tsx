/**
 * 语言切换组件
 */

import { useTranslation } from 'react-i18next';

export function LanguageSwitch() {
  const { t, i18n } = useTranslation('profile');
  const currentLang = i18n.language;

  const handleLanguageChange = (lang: 'zh-CN' | 'en-US') => {
    i18n.changeLanguage(lang);
  };

  return (
    <div className="flex items-center gap-1 bg-gray-100 dark:bg-[#252540] rounded-lg p-1">
      <button
        className={`px-3 py-1 rounded-md text-sm font-medium ${currentLang === 'zh-CN' ? 'bg-orange-500 dark:bg-gradient-to-r dark:from-orange-500 dark:to-amber-600 dark:shadow-[0_0_15px_rgba(249,115,22,0.3)] text-white shadow-sm' : 'text-gray-500 dark:text-[#a0a0b0] hover:text-gray-700 dark:hover:text-[#d0d0e0]'}`}
        onClick={() => handleLanguageChange('zh-CN')}
      >
        {t('language.zhCN')}
      </button>
      <button
        className={`px-3 py-1 rounded-md text-sm font-medium ${currentLang === 'en-US' ? 'bg-orange-500 dark:bg-gradient-to-r dark:from-orange-500 dark:to-amber-600 dark:shadow-[0_0_15px_rgba(249,115,22,0.3)] text-white shadow-sm' : 'text-gray-500 dark:text-[#a0a0b0] hover:text-gray-700 dark:hover:text-[#d0d0e0]'}`}
        onClick={() => handleLanguageChange('en-US')}
      >
        {t('language.enUS')}
      </button>
    </div>
  );
}