import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/components/Toast';
import { BasicLayout } from '@/layouts/BasicLayout';
import { LoginPage } from '@/pages/Login';
import { HomePage } from '@/pages/Home';
import { TenantListPage } from '@/pages/Tenant';
import { UserListPage } from '@/pages/User';
import { RoleListPage } from '@/pages/Role';
import { WorkspaceListPage } from '@/pages/Workspace';
import { ProfilePage } from '@/pages/Profile';
import '@/styles/globals.css';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { isAuthenticated, user } = useAuth();

  // 如果用户已登录但需要强制修改密码，跳转到登录页面显示修改密码弹窗
  const shouldShowLogin = !isAuthenticated || user?.force_change_password;

  return (
    <Routes>
      <Route
        path="/login"
        element={shouldShowLogin ? <LoginPage /> : <Navigate to="/" replace />}
      />
      {/* 首页 - 企业官网风格 */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <HomePage />
          </ProtectedRoute>
        }
      />
      {/* 功能模块 - 经典后台布局 */}
      <Route
        element={
          <ProtectedRoute>
            <BasicLayout />
          </ProtectedRoute>
        }
      >
        <Route path="tenant/list" element={<TenantListPage />} />
        <Route path="user/list" element={<UserListPage />} />
        <Route path="role/list" element={<RoleListPage />} />
        <Route path="workspace/list" element={<WorkspaceListPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}