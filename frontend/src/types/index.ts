// 用户相关类型
export interface UserTenantInfo {
  tenant_id: string;
  tenant_name: string;
  role: string | null; // 角色编码
  role_name: string | null; // 角色名称
}

export interface User {
  id: string;
  username: string;
  user_no?: string;
  real_name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  status: number;
  tenants?: UserTenantInfo[];
  last_login_at?: string;
  created_at: string;
  updated_at: string;
}

export interface UserCreate {
  username: string;
  user_no: string;
  real_name: string;
  email: string;
  phone: string;
  role_ids?: string[];
  tenant_ids?: string[]; // 可选，后续可通过设置分配
}

export interface UserUpdate {
  username?: string;
  user_no?: string;
  real_name?: string;
  email?: string;
  phone?: string;
}

export interface UserRoleAssign {
  tenant_id: string;
  role_ids: string[];
}

export interface UserTenantAssign {
  tenant_ids: string[];
}

// 租户相关类型
export interface Tenant {
  id: string;
  name: string;
  code: string;
  description?: string;
  status: number;
  max_users: number;
  current_users: number;
  expire_time?: string;
  created_at: string;
}

export interface TenantCreate {
  name: string;
  code?: string;
  description?: string;
  max_users?: number;
  expire_time?: string;
}

export interface TenantUpdate {
  name?: string;
  description?: string;
  max_users?: number;
  expire_time?: string;
}

export interface TenantConfig {
  admin_ids?: string[]; // 管理员用户ID列表
}

export interface TenantAdmin {
  id: string;
  username: string;
  real_name: string;
  email?: string;
  status: number;
}

export interface TenantAdmins {
  admins: TenantAdmin[];
}

export interface TenantUser {
  id: string;
  username: string;
  real_name: string;
  email?: string;
  status: number;
}

export interface TenantUsers {
  users: TenantUser[];
}

export interface TenantUsersUpdate {
  user_ids: string[];
}

// 角色相关类型
export interface Role {
  id: string;
  tenant_id?: string;
  name: string;
  code: string;
  description?: string;
  is_system: boolean;
  status: number;
  permissions?: Permission[];
  created_at: string;
}

export interface RoleCreate {
  name: string;
  code?: string;
  description?: string;
}

export interface RoleUpdate {
  name?: string;
  description?: string;
}

// 权限相关类型
export interface Permission {
  id: string;
  name: string;
  code: string;
  module: string;
  resource: string;
  action: string;
  description?: string;
}

// 认证相关类型
export interface LoginRequest {
  username: string;
  password: string;
}

export interface UserTenantSimple {
  tenant_id: string;
  tenant_name: string;
  tenant_code: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: CurrentUser;
}

export interface CurrentUser {
  id: string;
  tenant_id?: string;
  tenant_name?: string;
  username: string;
  real_name: string;
  email?: string;
  phone?: string;
  roles: string[];
  role_names: string[];
  permissions: string[];
  force_change_password?: boolean;
  tenants: UserTenantSimple[]; // 用户所属租户列表
}

export interface SwitchTenantResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: CurrentUser;
}

// 通用响应类型
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface PageData<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

// 分页查询参数
export interface PageQuery {
  page?: number;
  page_size?: number;
}

// 工作空间相关类型
export interface Workspace {
  id: string;
  tenant_id: string;
  name: string;
  code: string;
  description?: string;
  status: number;
  user_count: number;
  created_at: string;
}

export interface WorkspaceCreate {
  name: string;
  code?: string;
  description?: string;
}

export interface WorkspaceUpdate {
  name?: string;
  description?: string;
}

export interface WorkspaceUser {
  id: string;
  username: string;
  real_name: string;
  email?: string;
  status: number;
}

export interface WorkspaceUserAssign {
  user_ids: string[];
}

export interface UserWorkspaceSimple {
  id: string;
  name: string;
  code: string;
}