/**
 * 用户模块数据管理 Hook
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/api/request';
import { User, UserCreate, PageData } from '@/types';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';

const PAGE_SIZE = 10;
const DEFAULT_FORM_DATA: UserCreate = { username: '', user_no: '', real_name: '', email: '', phone: '', role_ids: [], tenant_ids: [] };

export function useUserList() {
  const { checkPermission, user } = useAuth();
  const { showToast } = useToast();

  // 列表数据
  const [users, setUsers] = useState<PageData<User> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [searchKeyword, setSearchKeyword] = useState('');
  const searchKeywordRef = useRef('');
  const [statusFilter, setStatusFilter] = useState('');

  // 权限检查
  const isSuperAdmin = user?.roles?.includes('SUPER_ADMIN') || !user?.tenant_id;
  const canCreate = checkPermission('user:create');
  const canEdit = checkPermission('user:edit');
  const canDelete = checkPermission('user:delete');
  const canEnable = checkPermission('user:enable');
  const canDisable = checkPermission('user:disable');
  const canResetPassword = checkPermission('user:reset-password');
  const canAssignUser = !isSuperAdmin && checkPermission('user:assign:normal');

  // 指标计算
  const metrics = {
    total: users?.total || 0,
    enabled: users?.items.filter(u => u.status === 1).length || 0,
    disabled: users?.items.filter(u => u.status === 0).length || 0,
  };

  // 获取列表数据
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.users.list({
        page,
        page_size: PAGE_SIZE,
        keyword: searchKeywordRef.current || undefined,
        status: statusFilter ? parseInt(statusFilter) : undefined,
      });
      setUsers(response.data);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // 用户操作
  const handleEnable = async (user: User) => {
    try {
      await api.users.enable(user.id);
      fetchUsers();
      showToast('用户已启用', 'success');
    } catch (error) {
      console.error('启用用户失败:', error);
      showToast('启用用户失败', 'danger');
    }
  };

  const handleDisable = async (user: User) => {
    try {
      await api.users.disable(user.id);
      fetchUsers();
      showToast('用户已禁用', 'success');
    } catch (error) {
      console.error('禁用用户失败:', error);
      showToast('禁用用户失败', 'danger');
    }
  };

  const handleDelete = async (userId: string): Promise<boolean> => {
    try {
      await api.users.delete(userId);
      fetchUsers();
      showToast('用户已删除', 'success');
      return true;
    } catch (error) {
      console.error('删除用户失败:', error);
      showToast('删除用户失败', 'danger');
      return false;
    }
  };

  const handleResetPassword = async (userId: string): Promise<boolean> => {
    try {
      await api.users.resetPassword(userId);
      showToast('密码已重置为初始密码：123456', 'success');
      return true;
    } catch (error) {
      console.error('重置密码失败:', error);
      showToast('重置密码失败', 'danger');
      return false;
    }
  };

  // 搜索更新
  const updateSearchKeyword = (value: string) => {
    setSearchKeyword(value);
    searchKeywordRef.current = value;
  };

  return {
    // 数据
    users,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    // 权限
    isSuperAdmin,
    canCreate,
    canEdit,
    canDelete,
    canEnable,
    canDisable,
    canResetPassword,
    canAssignUser,
    // 方法
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchUsers,
    handleEnable,
    handleDisable,
    handleDelete,
    handleResetPassword,
  };
}

export function useUserForm() {
  const { showToast } = useToast();

  const [formData, setFormData] = useState<UserCreate>(DEFAULT_FORM_DATA);
  const [formLoading, setFormLoading] = useState(false);

  // 初始化表单
  const initForm = (mode: 'create' | 'edit', user?: User) => {
    if (mode === 'create') {
      setFormData(DEFAULT_FORM_DATA);
    } else if (mode === 'edit' && user) {
      setFormData({
        username: user.username,
        user_no: user.user_no || '',
        real_name: user.real_name,
        email: user.email || '',
        phone: user.phone || '',
        role_ids: [],
        tenant_ids: user.tenants?.map(t => t.tenant_id) || [],
      });
    }
  };

  // 提交表单
  const submitForm = async (mode: 'create' | 'edit', userId?: string): Promise<boolean> => {
    setFormLoading(true);
    try {
      if (mode === 'create') {
        await api.users.create(formData);
        showToast('用户创建成功！初始密码：123456', 'success');
      } else if (mode === 'edit' && userId) {
        await api.users.update(userId, {
          username: formData.username,
          user_no: formData.user_no,
          real_name: formData.real_name,
          email: formData.email,
          phone: formData.phone,
        });
        showToast('用户信息已更新', 'success');
      }
      return true;
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { detail?: { message?: string } } } })?.response?.data?.detail?.message || '操作失败';
      showToast(message, 'danger');
      return false;
    } finally {
      setFormLoading(false);
    }
  };

  // 清空表单
  const clearForm = () => {
    setFormData(DEFAULT_FORM_DATA);
  };

  return {
    formData,
    setFormData,
    formLoading,
    initForm,
    submitForm,
    clearForm,
  };
}

export function useUserAssign() {
  const { showToast } = useToast();

  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [assignedUsers, setAssignedUsers] = useState<User[]>([]);
  const [originalAssignedUserIds, setOriginalAssignedUserIds] = useState<string[]>([]);
  const [leftSelectedIds, setLeftSelectedIds] = useState<string[]>([]);
  const [rightSelectedIds, setRightSelectedIds] = useState<string[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);

  // 计算变更
  const currentAssignedIds = assignedUsers.map(u => u.id);
  const toAddUserIds = currentAssignedIds.filter(id => !originalAssignedUserIds.includes(id));
  const toRemoveUserIds = originalAssignedUserIds.filter(id => !currentAssignedIds.includes(id));
  const hasChanges = toAddUserIds.length > 0 || toRemoveUserIds.length > 0;

  // 获取数据
  const fetchAssignData = async () => {
    setLeftSelectedIds([]);
    setRightSelectedIds([]);
    setAssignLoading(true);
    try {
      const response = await api.users.getAvailableForAssign();
      setAvailableUsers(response.data.available);
      setAssignedUsers(response.data.assigned);
      setOriginalAssignedUserIds(response.data.assigned.map(u => u.id));
    } catch (error) {
      console.error('获取用户列表失败:', error);
      showToast('获取用户列表失败', 'danger');
    } finally {
      setAssignLoading(false);
    }
  };

  // 穿梭操作
  const moveToRight = () => {
    const usersToAdd = availableUsers.filter(u => leftSelectedIds.includes(u.id));
    setAssignedUsers([...assignedUsers, ...usersToAdd]);
    setAvailableUsers(availableUsers.filter(u => !leftSelectedIds.includes(u.id)));
    setLeftSelectedIds([]);
  };

  const moveToLeft = () => {
    const usersToRemove = assignedUsers.filter(u => rightSelectedIds.includes(u.id));
    setAvailableUsers([...availableUsers, ...usersToRemove]);
    setAssignedUsers(assignedUsers.filter(u => !rightSelectedIds.includes(u.id)));
    setRightSelectedIds([]);
  };

  const moveAllToRight = () => {
    setAssignedUsers([...assignedUsers, ...availableUsers]);
    setAvailableUsers([]);
    setLeftSelectedIds([]);
  };

  const moveAllToLeft = () => {
    setAvailableUsers([...availableUsers, ...assignedUsers]);
    setAssignedUsers([]);
    setRightSelectedIds([]);
  };

  // 保存变更
  const submitAssign = async (): Promise<boolean> => {
    if (!hasChanges) {
      showToast('没有变更需要保存', 'warning');
      return false;
    }
    setAssignLoading(true);
    try {
      if (toAddUserIds.length > 0) {
        await api.users.assignToTenant(toAddUserIds);
      }
      if (toRemoveUserIds.length > 0) {
        await api.users.removeFromTenant(toRemoveUserIds);
      }
      const addMsg = toAddUserIds.length > 0 ? `添加 ${toAddUserIds.length} 个用户` : '';
      const removeMsg = toRemoveUserIds.length > 0 ? `移除 ${toRemoveUserIds.length} 个用户` : '';
      showToast(`用户分配已更新：${addMsg}${removeMsg}`, 'success');
      return true;
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { detail?: { message?: string } } } })?.response?.data?.detail?.message || '保存失败';
      showToast(message, 'danger');
      return false;
    } finally {
      setAssignLoading(false);
    }
  };

  return {
    // 数据
    availableUsers,
    assignedUsers,
    leftSelectedIds,
    rightSelectedIds,
    assignLoading,
    toAddUserIds,
    toRemoveUserIds,
    hasChanges,
    // 方法
    setLeftSelectedIds,
    setRightSelectedIds,
    fetchAssignData,
    moveToRight,
    moveToLeft,
    moveAllToRight,
    moveAllToLeft,
    submitAssign,
  };
}