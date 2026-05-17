/**
 * 角色模块数据管理 Hook
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/api/request';
import { Role, RoleCreate, Permission, PageData } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

const PAGE_SIZE = 10;
const DEFAULT_FORM_DATA: RoleCreate = { name: '', description: '' };

export function useRoleList() {
  const { checkPermission } = useAuth();
  const { showToast } = useToast();

  // 列表数据
  const [roles, setRoles] = useState<PageData<Role> | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [searchKeyword, setSearchKeyword] = useState('');
  const searchKeywordRef = useRef('');
  const [statusFilter, setStatusFilter] = useState('');

  // 权限检查
  const canCreate = checkPermission('role:create');
  const canEdit = checkPermission('role:edit');
  const canDelete = checkPermission('role:delete');
  const canConfigPermissions = checkPermission('role:assign-permission');

  // 指标计算
  const metrics = {
    total: roles?.total || 0,
    enabled: roles?.items.filter(r => r.status === 1).length || 0,
    disabled: roles?.items.filter(r => r.status === 0).length || 0,
  };

  // 获取列表数据
  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.roles.list({
        page,
        page_size: PAGE_SIZE,
        name: searchKeywordRef.current || undefined,
        status: statusFilter ? parseInt(statusFilter) : undefined,
      });
      setRoles(response.data);
    } catch (error) {
      console.error('获取角色列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  const fetchPermissions = useCallback(async () => {
    try {
      const response = await api.permissions.list();
      setPermissions(response.data);
    } catch (error) {
      console.error('获取权限列表失败:', error);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
    fetchPermissions();
  }, [fetchRoles, fetchPermissions]);

  // 角色操作
  const handleEnable = async (role: Role) => {
    try {
      await api.roles.enable(role.id);
      fetchRoles();
      showToast('角色已启用', 'success');
    } catch (error) {
      console.error('启用角色失败:', error);
      showToast('启用角色失败', 'danger');
    }
  };

  const handleDisable = async (role: Role) => {
    try {
      await api.roles.disable(role.id);
      fetchRoles();
      showToast('角色已禁用', 'success');
    } catch (error) {
      console.error('禁用角色失败:', error);
      showToast('禁用角色失败', 'danger');
    }
  };

  const handleDelete = async (roleId: string): Promise<boolean> => {
    try {
      await api.roles.delete(roleId);
      fetchRoles();
      showToast('角色已删除', 'success');
      return true;
    } catch (error) {
      console.error('删除角色失败:', error);
      showToast('删除角色失败', 'danger');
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
    roles,
    permissions,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    // 权限
    canCreate,
    canEdit,
    canDelete,
    canConfigPermissions,
    // 方法
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchRoles,
    handleEnable,
    handleDisable,
    handleDelete,
  };
}

export function useRoleForm() {
  const { showToast } = useToast();

  const [formData, setFormData] = useState<RoleCreate>(DEFAULT_FORM_DATA);
  const [formLoading, setFormLoading] = useState(false);

  // 初始化表单
  const initForm = (mode: 'create' | 'edit', role?: Role) => {
    if (mode === 'create') {
      setFormData(DEFAULT_FORM_DATA);
    } else if (role) {
      setFormData({
        name: role.name,
        description: role.description || '',
      });
    }
  };

  // 提交表单
  const submitForm = async (mode: 'create' | 'edit', roleId?: string): Promise<boolean> => {
    setFormLoading(true);
    try {
      if (mode === 'create') {
        await api.roles.create(formData);
        showToast('角色创建成功', 'success');
      } else if (mode === 'edit' && roleId) {
        await api.roles.update(roleId, {
          name: formData.name,
          description: formData.description,
        });
        showToast('角色更新成功', 'success');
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

export function useRolePermissions(permissions: Permission[]) {
  const { showToast } = useToast();

  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);
  const [permLoading, setPermLoading] = useState(false);

  // 获取角色权限
  const fetchRolePermissions = async (roleId: string) => {
    try {
      const response = await api.roles.getPermissions(roleId);
      setSelectedPermIds(response.data.map((p: Permission) => p.id));
    } catch (error) {
      console.error('获取角色权限失败:', error);
    }
  };

  // 切换权限
  const togglePermission = (permId: string, checked: boolean) => {
    if (checked) {
      setSelectedPermIds([...selectedPermIds, permId]);
    } else {
      setSelectedPermIds(selectedPermIds.filter(id => id !== permId));
    }
  };

  // 切换模块
  const toggleModule = (module: string, checked: boolean) => {
    const modulePermIds = permissions.filter(p => p.module === module).map(p => p.id);
    if (checked) {
      const newIds = new Set([...selectedPermIds, ...modulePermIds]);
      setSelectedPermIds(Array.from(newIds));
    } else {
      setSelectedPermIds(selectedPermIds.filter(id => !modulePermIds.includes(id)));
    }
  };

  // 全选
  const selectAll = () => {
    setSelectedPermIds(permissions.map(p => p.id));
  };

  // 清空
  const clearAll = () => {
    setSelectedPermIds([]);
  };

  // 提交权限配置
  const submitPermissions = async (roleId: string): Promise<boolean> => {
    setPermLoading(true);
    try {
      await api.roles.assignPermissions(roleId, selectedPermIds);
      showToast('权限配置已保存', 'success');
      return true;
    } catch (error: unknown) {
      console.error('配置权限失败:', error);
      const message = (error as { response?: { data?: { detail?: { message?: string } } } })?.response?.data?.detail?.message || '配置权限失败';
      showToast(message, 'danger');
      return false;
    } finally {
      setPermLoading(false);
    }
  };

  return {
    selectedPermIds,
    permLoading,
    fetchRolePermissions,
    togglePermission,
    toggleModule,
    selectAll,
    clearAll,
    submitPermissions,
  };
}