/**
 * 个人设置页面
 *
 * 功能：
 * - 基本信息展示
 * - 修改密码
 * - 编辑个人信息
 * - 语言偏好切换
 * - 主题设置
 */

import { useTranslation } from 'react-i18next';
import { Button, Spinner, Modal, Switch } from '@heroui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { InfoField, SettingCard, FormField, LanguageSwitch } from './components';
import { useProfileEdit, useProfilePassword } from './hooks';

export function ProfilePage() {
  const { t, i18n } = useTranslation('profile');
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const currentLang = i18n.language;

  // Hooks
  const {
    isEditModalOpen,
    setIsEditModalOpen,
    editLoading,
    editForm,
    setEditForm,
    openEditModal,
    saveProfile,
  } = useProfileEdit();

  const {
    isPasswordModalOpen,
    setIsPasswordModalOpen,
    passwordLoading,
    passwordForm,
    setPasswordForm,
    changePassword,
  } = useProfilePassword();

  // 渲染
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center gap-3 mb-6">
        <Icon icon="lucide:user-cog" width={24} className="text-orange-600 dark:text-[#f97316]" />
        <h1 className="text-xl font-semibold text-gray-900 dark:text-[#f0f0f5]">{t('title')}</h1>
      </div>

      {/* 基本信息 */}
      <SettingCard title={t('basicInfo')} icon="lucide:user" iconColor="bg-gradient-to-br from-orange-500 to-amber-500">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
          <div>
            <InfoField label={t('fields.username')} value={user?.username} />
            <InfoField label={t('fields.realName')} value={user?.real_name} editable onEdit={openEditModal} />
            <InfoField label={t('fields.email')} value={user?.email} editable onEdit={openEditModal} />
          </div>
          <div>
            <InfoField label={t('fields.phone')} value={user?.phone} editable onEdit={openEditModal} />
            <InfoField label={t('fields.currentTenant')} value={user?.tenant_name} />
            <InfoField label={t('fields.roles')} value={user?.role_names?.join(', ')} />
          </div>
        </div>
      </SettingCard>

      {/* 安全设置 */}
      <SettingCard title={t('securitySettings')} icon="lucide:shield" iconColor="bg-gradient-to-br from-orange-500 to-red-500">
        <div className="flex items-center justify-between py-3">
          <div>
            <label className="text-sm text-gray-500 dark:text-[#9090a0]">{t('password.title')}</label>
            <p className="text-gray-900 dark:text-[#f0f0f5] mt-1">{t('password.hint')}</p>
          </div>
          <Button variant="outline" size="sm" onPress={() => setIsPasswordModalOpen(true)}>
            <Icon icon="lucide:key" width={16} />
            {t('password.change')}
          </Button>
        </div>
      </SettingCard>

      {/* 偏好设置 */}
      <SettingCard title={t('preferences')} icon="lucide:sliders" iconColor="bg-gradient-to-br from-orange-500 to-yellow-500">
        <div className="space-y-4">
          {/* 语言偏好 */}
          <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-[#3a3a5a]">
            <div>
              <label className="text-sm text-gray-500 dark:text-[#9090a0]">{t('language.title')}</label>
              <p className="text-gray-900 dark:text-[#f0f0f5] mt-1">{currentLang === 'zh-CN' ? t('language.zhCN') : t('language.enUS')}</p>
            </div>
            <LanguageSwitch />
          </div>

          {/* 主题设置 */}
          <div className="flex items-center justify-between py-3">
            <div>
              <label className="text-sm text-gray-500 dark:text-[#9090a0]">{t('theme.darkMode')}</label>
              <p className="text-gray-900 dark:text-[#f0f0f5] mt-1">{t('theme.darkModeHint')}</p>
            </div>
            <Switch isSelected={theme === 'dark'} onChange={toggleTheme} aria-label={t('theme.darkMode')}>
              <Switch.Control><Switch.Thumb /></Switch.Control>
            </Switch>
          </div>
        </div>
      </SettingCard>

      {/* 编辑个人信息弹窗 */}
      <Modal.Backdrop isOpen={isEditModalOpen} onOpenChange={setIsEditModalOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-lg bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
              <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">{t('modal.editTitle')}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="px-6 py-4 space-y-4">
              <FormField
                label={t('fields.realName')}
                required
                placeholder={t('fields.realNamePlaceholder')}
                value={editForm.real_name}
                onChange={(v) => setEditForm({ ...editForm, real_name: v })}
              />
              <FormField
                label={t('fields.email')}
                placeholder={t('fields.emailPlaceholder')}
                value={editForm.email}
                onChange={(v) => setEditForm({ ...editForm, email: v })}
                type="email"
              />
              <FormField
                label={t('fields.phone')}
                placeholder={t('fields.phonePlaceholder')}
                value={editForm.phone}
                onChange={(v) => setEditForm({ ...editForm, phone: v })}
                type="tel"
              />
            </Modal.Body>
            <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
              <Button variant="primary" size="sm" className="bg-orange-500 dark:bg-gradient-to-r dark:from-orange-500 dark:to-amber-600 dark:shadow-[0_0_15px_rgba(249,115,22,0.3)] hover:bg-orange-600" onPress={saveProfile}>
                {editLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />{t('actions.save')}</span>}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* 修改密码弹窗 */}
      <Modal.Backdrop isOpen={isPasswordModalOpen} onOpenChange={setIsPasswordModalOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-lg bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
              <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">{t('modal.changePasswordTitle')}</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="px-6 py-4 space-y-4">
              <FormField
                label={t('password.newPassword')}
                required
                placeholder={t('password.newPasswordPlaceholder')}
                value={passwordForm.new_password}
                onChange={(v) => setPasswordForm({ ...passwordForm, new_password: v })}
                type="password"
              />
              <FormField
                label={t('password.confirmPassword')}
                required
                placeholder={t('password.confirmPasswordPlaceholder')}
                value={passwordForm.confirm_password}
                onChange={(v) => setPasswordForm({ ...passwordForm, confirm_password: v })}
                type="password"
              />
            </Modal.Body>
            <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
              <Button variant="primary" size="sm" className="bg-orange-500 dark:bg-gradient-to-r dark:from-orange-500 dark:to-amber-600 dark:shadow-[0_0_15px_rgba(249,115,22,0.3)] hover:bg-orange-600" onPress={changePassword}>
                {passwordLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />{t('actions.save')}</span>}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}