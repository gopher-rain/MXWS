import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// 导入中文翻译
import zhCommon from './locales/zh-CN/common.json';
import zhAuth from './locales/zh-CN/auth.json';
import zhTenant from './locales/zh-CN/tenant.json';
import zhUser from './locales/zh-CN/user.json';
import zhRole from './locales/zh-CN/role.json';
import zhWorkspace from './locales/zh-CN/workspace.json';
import zhProfile from './locales/zh-CN/profile.json';
import zhHome from './locales/zh-CN/home.json';

// 导入英文翻译
import enCommon from './locales/en-US/common.json';
import enAuth from './locales/en-US/auth.json';
import enTenant from './locales/en-US/tenant.json';
import enUser from './locales/en-US/user.json';
import enRole from './locales/en-US/role.json';
import enWorkspace from './locales/en-US/workspace.json';
import enProfile from './locales/en-US/profile.json';
import enHome from './locales/en-US/home.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      'zh-CN': {
        common: zhCommon,
        auth: zhAuth,
        tenant: zhTenant,
        user: zhUser,
        role: zhRole,
        workspace: zhWorkspace,
        profile: zhProfile,
        home: zhHome,
      },
      'en-US': {
        common: enCommon,
        auth: enAuth,
        tenant: enTenant,
        user: enUser,
        role: enRole,
        workspace: enWorkspace,
        profile: enProfile,
        home: enHome,
      },
    },
    fallbackLng: 'zh-CN',
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18nextLng',
    },
  });

export default i18n;