/**
 * 租户列表数据管理 Hook
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/api/request';
import { getTenantMenus, TenantMenu } from '@/api/menu';
import { Tenant, TenantCreate, PageData } from '@/types';
import { useToast } from '@/components/Toast';
import { TenantConfigData, TenantDetailData } from '../types';

const PAGE_SIZE = 10;
const DEFAULT_FORM_DATA: TenantCreate = { name: '', description: '' };

export function useTenantList() {
  const { showToast } = useToast();

  // 列表数据
  const [tenants, setTenants] = useState<PageData<Tenant> | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [searchKeyword, setSearchKeyword] = useState('');
  const searchKeywordRef = useRef('');
  const [statusFilter, setStatusFilter] = useState('');

  // 指标计算
  const metrics = {
    total: tenants?.total || 0,
    enabled: tenants?.items.filter(t => t.status === 1).length || 0,
    disabled: tenants?.items.filter(t => t.status === 0).length || 0,
  };

  // 获取列表数据
  const fetchTenants = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.tenants.list({
        page,
        page_size: PAGE_SIZE,
        name: searchKeywordRef.current || undefined,
        status: statusFilter ? parseInt(statusFilter) : undefined,
      });
      setTenants(response.data);
    } catch (error) {
      console.error('获取租户列表失败:', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchTenants();
  }, [fetchTenants]);

  // CRUD 操作
  const handleEnable = async (tenant: Tenant) => {
    try {
      await api.tenants.enable(tenant.id);
      fetchTenants();
      showToast('租户已启用', 'success');
    } catch (error) {
      console.error('启用租户失败:', error);
      showToast('启用租户失败', 'danger');
    }
  };

  const handleDisable = async (tenant: Tenant) => {
    try {
      await api.tenants.disable(tenant.id);
      fetchTenants();
      showToast('租户已禁用', 'success');
    } catch (error) {
      console.error('禁用租户失败:', error);
      showToast('禁用租户失败', 'danger');
    }
  };

  const handleDelete = async (tenantId: string): Promise<boolean> => {
    try {
      await api.tenants.delete(tenantId);
      fetchTenants();
      showToast('租户已删除', 'success');
      return true;
    } catch (error) {
      console.error('删除租户失败:', error);
      showToast('删除租户失败', 'danger');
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
    tenants,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    // 方法
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchTenants,
    handleEnable,
    handleDisable,
    handleDelete,
  };
}

export function useTenantForm() {
  const { showToast } = useToast();

  const [formData, setFormData] = useState<TenantCreate>(DEFAULT_FORM_DATA);
  const [formLoading, setFormLoading] = useState(false);

  // 初始化表单
  const initForm = (mode: 'create' | 'edit', tenant?: Tenant) => {
    if (mode === 'create') {
      setFormData(DEFAULT_FORM_DATA);
    } else if (mode === 'edit' && tenant) {
      setFormData({
        name: tenant.name,
        description: tenant.description || '',
        max_users: tenant.max_users,
      });
    }
  };

  // 提交表单
  const submitForm = async (mode: 'create' | 'edit', tenantId?: string): Promise<boolean> => {
    setFormLoading(true);
    try {
      if (mode === 'create') {
        await api.tenants.create(formData);
        showToast('租户创建成功', 'success');
      } else if (mode === 'edit' && tenantId) {
        await api.tenants.update(tenantId, formData);
        showToast('租户更新成功', 'success');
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

  return {
    formData,
    setFormData,
    formLoading,
    initForm,
    submitForm,
  };
}

export function useTenantDetail() {
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<TenantDetailData>({ users: [], menus: [] });

  // 获取详情数据
  const fetchDetail = async (tenantId: string) => {
    setDetailLoading(true);
    try {
      const [usersResponse, menusResponse] = await Promise.all([
        api.tenants.getUsers(tenantId),
        getTenantMenus(tenantId),
      ]);
      setDetailData({
        users: usersResponse.data.users,
        menus: menusResponse.data,
      });
    } catch (error) {
      console.error('获取租户详情数据失败:', error);
      setDetailData({ users: [], menus: [] });
    } finally {
      setDetailLoading(false);
    }
  };

  // 清空详情数据
  const clearDetail = () => {
    setDetailData({ users: [], menus: [] });
  };

  return {
    detailLoading,
    detailData,
    fetchDetail,
    clearDetail,
  };
}

export function useTenantConfig() {
  const { showToast } = useToast();

  const [configLoading, setConfigLoading] = useState(false);
  const [configData, setConfigData] = useState<TenantConfigData>({
    allUsers: [],
    tenantUserIds: [],
    userRoles: {},
    tenantRoles: [],
    allMenus: [],
    selectedMenuIds: [],
  });

  // 获取配置数据
  const fetchConfig = async (tenantId: string) => {
    setConfigLoading(true);
    try {
      const [allUsersResponse, rolesResponse, tenantUsersResponse, menusResponse, tenantMenusResponse] = await Promise.all([
        api.users.list({ page: 1, page_size: 100 }),
        api.tenants.getRoles(tenantId),
        api.tenants.getUsers(tenantId),
        api.menus.list({ page: 1 }),
        getTenantMenus(tenantId),
      ]);

      const filteredUsers = allUsersResponse.data.items.filter(u => u.username !== 'admin');
      const tenantUsers = tenantUsersResponse.data.users.filter(u => u.username !== 'admin');

      // 获取每个用户的角色
      const rolesMap: Record<string, string | null> = {};
      for (const user of tenantUsers) {
        try {
          const userRolesResponse = await api.users.getRoles(user.id, tenantId);
          rolesMap[user.id] = userRolesResponse.data.length > 0 ? userRolesResponse.data[0].id : null;
        } catch {
          rolesMap[user.id] = null;
        }
      }

      setConfigData({
        allUsers: filteredUsers,
        tenantUserIds: tenantUsers.map(u => u.id),
        userRoles: rolesMap,
        tenantRoles: rolesResponse.data,
        allMenus: menusResponse.data.items,
        selectedMenuIds: tenantMenusResponse.data.map((tm: TenantMenu) => tm.menu_id),
      });
    } catch (error) {
      console.error('获取租户配置失败:', error);
      showToast('获取租户配置信息失败', 'danger');
    } finally {
      setConfigLoading(false);
    }
  };

  // 更新用户角色
  const updateUserRole = (userId: string, roleId: string | null) => {
    setConfigData(prev => ({
      ...prev,
      userRoles: { ...prev.userRoles, [userId]: roleId },
    }));
  };

  // 更新选中用户
  const updateSelectedUsers = (userIds: string[]) => {
    setConfigData(prev => ({
      ...prev,
      tenantUserIds: userIds,
    }));
  };

  // 更新菜单选中状态
  const toggleMenu = (menuId: string, checked: boolean) => {
    setConfigData(prev => ({
      ...prev,
      selectedMenuIds: checked
        ? [...prev.selectedMenuIds, menuId]
        : prev.selectedMenuIds.filter(id => id !== menuId),
    }));
  };

  // 提交用户配置
  const submitUsersConfig = async (tenantId: string): Promise<boolean> => {
    setConfigLoading(true);
    try {
      await api.tenants.updateUsers(tenantId, { user_ids: configData.tenantUserIds });
      const tenantUserRole = configData.tenantRoles.find(r => r.code === 'TENANT_USER');
      for (const userId of configData.tenantUserIds) {
        const finalRoleId = configData.userRoles[userId] || (tenantUserRole?.id || null);
        try {
          await api.users.assignRoles(userId, tenantId, finalRoleId);
        } catch (e) {
          console.error('分配角色失败:', e);
        }
      }
      showToast('用户管理设置成功', 'success');
      return true;
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { detail?: { message?: string } } } })?.response?.data?.detail?.message || '用户管理设置失败';
      showToast(message, 'danger');
      return false;
    } finally {
      setConfigLoading(false);
    }
  };

  // 提交菜单配置
  const submitMenusConfig = async (tenantId: string): Promise<boolean> => {
    setConfigLoading(true);
    try {
      const { assignTenantMenus } = await import('@/api/menu');
      await assignTenantMenus(tenantId, configData.selectedMenuIds);
      showToast('菜单权限设置成功', 'success');
      return true;
    } catch (error) {
      console.error('保存菜单权限失败:', error);
      showToast('保存菜单权限失败', 'danger');
      return false;
    } finally {
      setConfigLoading(false);
    }
  };

  // 获取默认角色ID
  const defaultRoleId = configData.tenantRoles.find(r => r.code === 'TENANT_USER')?.id || null;

  return {
    configLoading,
    configData,
    defaultRoleId,
    fetchConfig,
    updateUserRole,
    updateSelectedUsers,
    toggleMenu,
    submitUsersConfig,
    submitMenusConfig,
  };
}