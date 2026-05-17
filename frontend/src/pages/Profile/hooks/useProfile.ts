/**
 * 个人设置模块数据管理 Hook
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/api/request';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { EditFormData, PasswordFormData } from '../types';

export function useProfileEdit() {
  const { t } = useTranslation('profile');
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editForm, setEditForm] = useState<EditFormData>({
    real_name: user?.real_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });

  // 打开编辑弹窗
  const openEditModal = () => {
    setEditForm({
      real_name: user?.real_name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    });
    setIsEditModalOpen(true);
  };

  // 保存个人信息
  const saveProfile = async (): Promise<boolean> => {
    if (!editForm.real_name.trim()) {
      showToast(t('toast.enterName'), 'warning');
      return false;
    }
    if (!user) return false;

    setEditLoading(true);
    try {
      await api.users.update(user.id, {
        real_name: editForm.real_name,
        email: editForm.email,
        phone: editForm.phone,
      });
      setIsEditModalOpen(false);
      refreshUser();
      showToast(t('toast.infoUpdated'), 'success');
      return true;
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { detail?: { message?: string } } } })?.response?.data?.detail?.message || t('toast.updateFailed');
      showToast(message, 'danger');
      return false;
    } finally {
      setEditLoading(false);
    }
  };

  return {
    isEditModalOpen,
    setIsEditModalOpen,
    editLoading,
    editForm,
    setEditForm,
    openEditModal,
    saveProfile,
  };
}

export function useProfilePassword() {
  const { t } = useTranslation('profile');
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordForm, setPasswordForm] = useState<PasswordFormData>({
    new_password: '',
    confirm_password: '',
  });

  // 修改密码
  const changePassword = async (): Promise<boolean> => {
    if (!passwordForm.new_password) {
      showToast(t('toast.enterPassword'), 'warning');
      return false;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      showToast(t('toast.passwordMismatch'), 'warning');
      return false;
    }
    if (passwordForm.new_password.length < 6) {
      showToast(t('password.minLength'), 'warning');
      return false;
    }
    if (!user) return false;

    setPasswordLoading(true);
    try {
      await api.users.setPassword(user.id, passwordForm.new_password);
      setIsPasswordModalOpen(false);
      setPasswordForm({ new_password: '', confirm_password: '' });
      showToast(t('toast.passwordChanged'), 'success');
      setPasswordLoading(false);
      // 退出登录
      await logout();
      return true;
    } catch (error: unknown) {
      setPasswordLoading(false);
      const message = (error as { response?: { data?: { detail?: { message?: string } } } })?.response?.data?.detail?.message || t('toast.changePasswordFailed');
      showToast(message, 'danger');
      return false;
    }
  };

  return {
    isPasswordModalOpen,
    setIsPasswordModalOpen,
    passwordLoading,
    passwordForm,
    setPasswordForm,
    changePassword,
  };
}