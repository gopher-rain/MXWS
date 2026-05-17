import { useTranslation } from 'react-i18next';
import { useToast } from '@/components/Toast';

/**
 * Toast 消息国际化 hook
 *
 * 提供自动翻译的 Toast 消息方法
 */
export function useToastMessage() {
  const { t } = useTranslation();
  const { showToast } = useToast();

  return {
    success: (key: string, options?: Record<string, unknown>) =>
      showToast(t(key, options), 'success'),
    error: (key: string, options?: Record<string, unknown>) =>
      showToast(t(key, options), 'danger'),
    warning: (key: string, options?: Record<string, unknown>) =>
      showToast(t(key, options), 'warning'),
    info: (key: string, options?: Record<string, unknown>) =>
      showToast(t(key, options), 'accent'),
  };
}