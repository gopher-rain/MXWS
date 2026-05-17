import axios, { AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import { ApiResponse, PageData, Permission, Tenant, TenantCreate, TenantUpdate, TenantConfig, TenantAdmins, TenantUsers, TenantUsersUpdate, User, UserCreate, UserUpdate, UserTenantInfo, Role, RoleCreate, RoleUpdate, Workspace, WorkspaceCreate, WorkspaceUpdate, WorkspaceUser, UserWorkspaceSimple } from '@/types';
import { Menu } from '@/api/menu';

const BASE_URL = '/api/v1';

class Request {
  private instance: AxiosInstance;

  constructor() {
    this.instance = axios.create({
      baseURL: BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // 请求拦截器
    this.instance.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // 响应拦截器
    this.instance.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        // 401 错误处理：登录接口的 401 不跳转，其他接口的 401 跳转到登录页
        if (error.response?.status === 401) {
          const url = error.config?.url || '';
          // 登录相关接口的 401 错误不跳转，让页面自行处理
          if (!url.includes('/auth/login') && !url.includes('/auth/switch-tenant')) {
            localStorage.removeItem('access_token');
            localStorage.removeItem('refresh_token');
            localStorage.removeItem('user_info');
            // 如果不在登录页面，才跳转
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login';
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.instance.get<ApiResponse<T>>(url, config);
    return response.data;
  }

  async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.instance.post<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.instance.put<ApiResponse<T>>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<ApiResponse<T>> {
    const response = await this.instance.delete<ApiResponse<T>>(url, config);
    return response.data;
  }
}

export const request = new Request();

// API接口定义
export const api = {
  // 认证接口
  auth: {
    login: (username: string, password: string) =>
      request.post('/auth/login', { username, password }),
    logout: () => request.post('/auth/logout'),
    refresh: () => request.post('/auth/refresh'),
    permissions: () => request.get('/auth/permissions'),
    switchTenant: (tenant_id: string) =>
      request.post('/auth/switch-tenant', { tenant_id }),
    changePassword: (old_password: string, new_password: string) =>
      request.put('/auth/change-password', { old_password, new_password }),
    forceChangePassword: (new_password: string) =>
      request.put('/auth/force-change-password', { new_password }),
  },

  // 租户接口
  tenants: {
    list: (params: { page?: number; page_size?: number; name?: string; code?: string; status?: number }) =>
      request.get<PageData<Tenant>>('/tenants', { params }),
    get: (id: string) => request.get<Tenant>(`/tenants/${id}`),
    create: (data: TenantCreate) => request.post<Tenant>('/tenants', data),
    update: (id: string, data: TenantUpdate) => request.put<Tenant>(`/tenants/${id}`, data),
    delete: (id: string) => request.delete(`/tenants/${id}`),
    enable: (id: string) => request.put(`/tenants/${id}/enable`),
    disable: (id: string) => request.put(`/tenants/${id}/disable`),
    getAdmins: (id: string) => request.get<TenantAdmins>(`/tenants/${id}/admins`),
    updateConfig: (id: string, data: TenantConfig) => request.put<Tenant>(`/tenants/${id}/config`, data),
    getUsers: (id: string) => request.get<TenantUsers>(`/tenants/${id}/users`),
    updateUsers: (id: string, data: TenantUsersUpdate) => request.put<Tenant>(`/tenants/${id}/users`, data),
    getRoles: (id: string) => request.get<Role[]>(`/tenants/${id}/roles`),
  },

  // 用户接口
  users: {
    list: (params: { page?: number; page_size?: number; keyword?: string; status?: number; tenant_id?: string }) =>
      request.get<PageData<User>>('/users', { params }),
    get: (id: string) => request.get<User>(`/users/${id}`),
    create: (data: UserCreate) => request.post<User>('/users', data),
    update: (id: string, data: UserUpdate) => request.put<User>(`/users/${id}`, data),
    delete: (id: string) => request.delete(`/users/${id}`),
    enable: (id: string) => request.put(`/users/${id}/enable`),
    disable: (id: string) => request.put(`/users/${id}/disable`),
    resetPassword: (id: string) => request.put<string>(`/users/${id}/reset-password`),
    changePassword: (id: string, old_password: string, new_password: string) =>
      request.put(`/users/${id}/change-password`, { old_password, new_password }),
    setPassword: (id: string, new_password: string) =>
      request.put(`/users/${id}/set-password`, { new_password }),
    assignTenants: (id: string, tenant_ids: string[]) => request.put(`/users/${id}/tenants`, { tenant_ids }),
    getTenants: (id: string) => request.get<UserTenantInfo[]>(`/users/${id}/tenants`),
    assignRoles: (id: string, tenant_id: string, role_id: string | null) => request.put(`/users/${id}/roles`, { tenant_id, role_id }),
    getRoles: (id: string, tenant_id: string) => request.get<Role[]>(`/users/${id}/roles`, { params: { tenant_id } }),
    assignToTenant: (user_ids: string[]) => request.post('/users/assign-to-tenant', { user_ids }),
    removeFromTenant: (user_ids: string[]) => request.post('/users/remove-from-tenant', { user_ids }),
    getAvailableForAssign: () => request.get<{ available: User[]; assigned: User[] }>('/users/available-for-assign'),
  },

  // 角色接口
  roles: {
    list: (params: { page?: number; page_size?: number; name?: string; code?: string; status?: number }) =>
      request.get<PageData<Role>>('/roles', { params }),
    get: (id: string) => request.get<Role>(`/roles/${id}`),
    create: (data: RoleCreate) => request.post<Role>('/roles', data),
    update: (id: string, data: RoleUpdate) => request.put<Role>(`/roles/${id}`, data),
    delete: (id: string) => request.delete(`/roles/${id}`),
    enable: (id: string) => request.put(`/roles/${id}/enable`),
    disable: (id: string) => request.put(`/roles/${id}/disable`),
    getPermissions: (id: string) => request.get<Permission[]>(`/roles/${id}/permissions`),
    assignPermissions: (id: string, permission_ids: string[]) =>
      request.put(`/roles/${id}/permissions`, { permission_ids }),
  },

  // 权限接口
  permissions: {
    list: () => request.get<Permission[]>('/permissions'),
  },

  // 菜单接口
  menus: {
    list: (params: { page?: number; page_size?: number }) =>
      request.get<PageData<Menu>>('/menus', { params }),
  },

  // 工作空间接口
  workspaces: {
    list: (params: { page?: number; page_size?: number; name?: string; code?: string; status?: number }) =>
      request.get<PageData<Workspace>>('/workspaces', { params }),
    get: (id: string) => request.get<Workspace>(`/workspaces/${id}`),
    create: (data: WorkspaceCreate) => request.post<Workspace>('/workspaces', data),
    update: (id: string, data: WorkspaceUpdate) => request.put<Workspace>(`/workspaces/${id}`, data),
    delete: (id: string) => request.delete(`/workspaces/${id}`),
    enable: (id: string) => request.put(`/workspaces/${id}/enable`),
    disable: (id: string) => request.put(`/workspaces/${id}/disable`),
    getUsers: (id: string) => request.get<WorkspaceUser[]>(`/workspaces/${id}/users`),
    assignUsers: (id: string, user_ids: string[]) => request.put(`/workspaces/${id}/users`, { user_ids }),
    getMy: () => request.get<UserWorkspaceSimple[]>('/workspaces/my'),
  },
};