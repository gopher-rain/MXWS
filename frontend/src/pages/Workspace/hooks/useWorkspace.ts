/**
 * 工作空间模块数据管理 Hook
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/api/request';
import { Workspace, WorkspaceCreate, PageData, User } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

const PAGE_SIZE = 10;
const DEFAULT_FORM_DATA: WorkspaceCreate = { name: '', description: '' };

export function useWorkspaceList() {
  const { checkPermission } = useAuth();
  const { showToast } = useToast();

  // 列表数据
  const [workspaces, setWorkspaces] = useState<PageData<Workspace> | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [searchKeyword, setSearchKeyword] = useState('');
  const searchKeywordRef = useRef('');
  const [statusFilter, setStatusFilter] = useState('');

  // 权限检查
  const canCreate = checkPermission('workspace:create');
  const canEdit = checkPermission('workspace:edit');
  const canDelete = checkPermission('workspace:delete');
  const canAssignUser = checkPermission('workspace:assign-user');

  // 指标计算
  const metrics = {
    total: workspaces?.total || 0,
    enabled: workspaces?.items.filter(w => w.status === 1).length || 0,
    disabled: workspaces?.items.filter(w => w.status === 0).length || 0,
  };

  // 获取列表数据
  const fetchWorkspaces = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.workspaces.list({
        page,
        page_size: PAGE_SIZE,
        name: searchKeywordRef.current || undefined,
        status: statusFilter ? parseInt(statusFilter) : undefined,
      });
      setWorkspaces(response.data);
    } catch (error) {
      console.error('获取工作空间列表失败:', error);
      showToast('获取工作空间列表失败', 'danger');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  const fetchUsers = useCallback(async () => {
    try {
      const response = await api.users.list({ page: 1, page_size: 100 });
      setUsers(response.data.items);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    }
  }, []);

  useEffect(() => {
    fetchWorkspaces();
    fetchUsers();
  }, [fetchWorkspaces, fetchUsers]);

  // 工作空间操作
  const handleEnable = async (workspace: Workspace) => {
    try {
      await api.workspaces.enable(workspace.id);
      fetchWorkspaces();
      showToast('工作空间已启用', 'success');
    } catch (error) {
      console.error('启用工作空间失败:', error);
      showToast('启用工作空间失败', 'danger');
    }
  };

  const handleDisable = async (workspace: Workspace) => {
    try {
      await api.workspaces.disable(workspace.id);
      fetchWorkspaces();
      showToast('工作空间已禁用', 'success');
    } catch (error) {
      console.error('禁用工作空间失败:', error);
      showToast('禁用工作空间失败', 'danger');
    }
  };

  const handleDelete = async (workspaceId: string): Promise<boolean> => {
    try {
      await api.workspaces.delete(workspaceId);
      fetchWorkspaces();
      showToast('工作空间已删除', 'success');
      return true;
    } catch (error) {
      console.error('删除工作空间失败:', error);
      showToast('删除工作空间失败', 'danger');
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
    workspaces,
    users,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    // 权限
    canCreate,
    canEdit,
    canDelete,
    canAssignUser,
    // 方法
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchWorkspaces,
    handleEnable,
    handleDisable,
    handleDelete,
  };
}

export function useWorkspaceForm() {
  const { showToast } = useToast();

  const [formData, setFormData] = useState<WorkspaceCreate>(DEFAULT_FORM_DATA);
  const [formLoading, setFormLoading] = useState(false);

  // 初始化表单
  const initForm = (mode: 'create' | 'edit', workspace?: Workspace) => {
    if (mode === 'create') {
      setFormData(DEFAULT_FORM_DATA);
    } else if (workspace) {
      setFormData({
        name: workspace.name,
        code: workspace.code,
        description: workspace.description || '',
      });
    }
  };

  // 提交表单
  const submitForm = async (mode: 'create' | 'edit', workspaceId?: string): Promise<boolean> => {
    if (!formData.name.trim()) {
      showToast('请输入工作空间名称', 'warning');
      return false;
    }
    setFormLoading(true);
    try {
      if (mode === 'create') {
        await api.workspaces.create({ name: formData.name, description: formData.description });
        showToast('工作空间创建成功', 'success');
      } else if (mode === 'edit' && workspaceId) {
        await api.workspaces.update(workspaceId, { name: formData.name, description: formData.description });
        showToast('工作空间信息已更新', 'success');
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

export function useWorkspaceAssign(users: User[]) {
  const { showToast } = useToast();

  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [assignedUsers, setAssignedUsers] = useState<User[]>([]);
  const [leftSelectedIds, setLeftSelectedIds] = useState<string[]>([]);
  const [rightSelectedIds, setRightSelectedIds] = useState<string[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);

  // 获取工作空间用户
  const fetchWorkspaceUsers = async (workspaceId: string) => {
    setLeftSelectedIds([]);
    setRightSelectedIds([]);
    try {
      const response = await api.workspaces.getUsers(workspaceId);
      const assignedUserIds = response.data.map(u => u.id);
      const assigned = users.filter(u => assignedUserIds.includes(u.id));
      const available = users.filter(u => !assignedUserIds.includes(u.id));
      setAssignedUsers(assigned);
      setAvailableUsers(available);
    } catch (error) {
      console.error('获取工作空间用户失败:', error);
      showToast('获取工作空间用户失败', 'danger');
    }
  };

  // 穿梭操作
  const moveToRight = () => {
    const toMove = availableUsers.filter(u => leftSelectedIds.includes(u.id));
    setAssignedUsers([...assignedUsers, ...toMove]);
    setAvailableUsers(availableUsers.filter(u => !leftSelectedIds.includes(u.id)));
    setLeftSelectedIds([]);
  };

  const moveToLeft = () => {
    const toMove = assignedUsers.filter(u => rightSelectedIds.includes(u.id));
    setAvailableUsers([...availableUsers, ...toMove]);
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

  // 保存用户分配
  const submitAssign = async (workspaceId: string): Promise<boolean> => {
    setAssignLoading(true);
    try {
      const userIds = assignedUsers.map(u => u.id);
      await api.workspaces.assignUsers(workspaceId, userIds);
      showToast('用户分配成功', 'success');
      return true;
    } catch (error) {
      console.error('用户分配失败:', error);
      showToast('用户分配失败', 'danger');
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
    // 方法
    setLeftSelectedIds,
    setRightSelectedIds,
    fetchWorkspaceUsers,
    moveToRight,
    moveToLeft,
    moveAllToRight,
    moveAllToLeft,
    submitAssign,
  };
}