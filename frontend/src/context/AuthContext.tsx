import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { CurrentUser, SwitchTenantResponse } from '@/types';
import { api } from '@/api/request';

interface AuthContextType {
  user: CurrentUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (username: string, password: string) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  checkPermission: (permission: string) => boolean;
  refreshUser: () => Promise<void>;
  switchTenant: (tenant_id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const userInfoStr = localStorage.getItem('user_info');
      if (userInfoStr) {
        setUser(JSON.parse(userInfoStr));
      }
      setLoading(false);
    } catch {
      setUser(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (username: string, password: string): Promise<CurrentUser> => {
    const response = await api.auth.login(username, password);
    const data = response.data as {
      access_token: string;
      refresh_token: string;
      user: CurrentUser;
    };
    const { access_token, refresh_token, user } = data;

    localStorage.setItem('access_token', access_token);
    localStorage.setItem('refresh_token', refresh_token);
    localStorage.setItem('user_info', JSON.stringify(user));
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch {
      // ignore
    }
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_info');
    setUser(null);
  }, []);

  const switchTenant = useCallback(async (tenant_id: string) => {
    const response = await api.auth.switchTenant(tenant_id);
    const data = response.data as SwitchTenantResponse;
    const { access_token, refresh_token, user } = data;

    localStorage.setItem('access_token', access_token);
    localStorage.setItem('refresh_token', refresh_token);
    localStorage.setItem('user_info', JSON.stringify(user));
    setUser(user);
  }, []);

  const checkPermission = useCallback((permission: string): boolean => {
    if (!user) return false;
    // 超级管理员拥有所有权限
    if (user.tenant_id === null || user.tenant_id === undefined) return true;
    if (!user.permissions) return false;
    if (user.permissions.includes('*')) return true;
    return user.permissions.includes(permission);
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        logout,
        checkPermission,
        refreshUser,
        switchTenant,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}