/**
 * 埃础布局 Header 组件
 * 用于所有内页面的顶部导航
 */

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dropdown, Avatar } from '@heroui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '@/api/request';
import { UserWorkspaceSimple } from '@/types';
import { IndicatorDropdown, IndicatorStatic } from '@/pages/Home/components';

// 路径与模块名称映射
const MODULE_MAP: Record<string, string> = {
  '/tenant/list': 'menus.tenant',
  '/user/list': 'menus.user',
  '/role/list': 'menus.role',
  '/workspace/list': 'menus.workspace',
  '/profile': 'menus.profile',
};

export function Header() {
  const { t, i18n } = useTranslation('home');
  const { user, logout, switchTenant } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // 工作空间状态
  const [workspaces, setWorkspaces] = useState<UserWorkspaceSimple[]>([]);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);

  // 获取工作空间
  useEffect(() => {
    if (user?.tenant_id) {
      api.workspaces.getMy()
        .then((res) => {
          setWorkspaces(res.data);
          const storedId = localStorage.getItem('current_workspace_id');
          const validId = storedId && res.data.some((ws) => ws.id === storedId) ? storedId : res.data[0]?.id;
          if (validId) {
            setCurrentWorkspaceId(validId);
            localStorage.setItem('current_workspace_id', validId);
          }
        })
        .catch((err) => console.error('获取工作空间失败:', err));
    }
  }, [user?.tenant_id]);

  // 切换工作空间
  const handleSwitchWorkspace = (workspaceId: string) => {
    setCurrentWorkspaceId(workspaceId);
    localStorage.setItem('current_workspace_id', workspaceId);
  };

  // 切换租户
  const handleSwitchTenant = async (tenantId: string) => {
    try {
      await switchTenant(tenantId);
      window.location.reload();
    } catch (error) {
      console.error('切换租户失败:', error);
    }
  };

  // 退出登录
  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  // 角色和显示条件
  const isTenantAdmin = user?.roles?.includes('TENANT_ADMIN');
  const showTenantSwitch = user?.tenant_id && user?.tenants?.length > 1;
  const showWorkspaceSwitch = user?.tenant_id && !isTenantAdmin && workspaces.length > 1;
  const currentWorkspace = workspaces.find((ws) => ws.id === currentWorkspaceId);
  const moduleName = MODULE_MAP[location.pathname] ? t(MODULE_MAP[location.pathname]) : '';

  return (
    <header className="h-16 bg-white dark:bg-[#151528] border-b border-gray-100 dark:border-[#3a3a5a] flex items-center justify-between px-8 fixed top-0 left-0 right-0 z-50 dark:shadow-[0_0_20px_rgba(99,102,241,0.1)]">
      {/* 左侧：Logo + 模块名称 */}
      <div className="flex items-end gap-2">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <img src="/images/logo.png" alt="Logo" className="w-10 h-10 object-contain" />
          <span className="text-xl font-semibold text-gray-800 dark:text-[#00d4ff] dark:drop-shadow-[0_0_10px_rgba(0,212,255,0.5)] leading-10">
            {i18n.language === 'zh-CN' ? '梦溪智源平台' : 'MXWS Platform'}
          </span>
        </div>
        {moduleName && (
          <>
            <span className="text-gray-300 dark:text-[#3a3a5a] leading-10">|</span>
            <span className="text-base text-gray-600 dark:text-[#a0a0b0] leading-10">{moduleName}</span>
          </>
        )}
      </div>

      {/* 右侧指示器 */}
      <div className="flex items-center gap-4">
        {/* 租户信息 */}
        {user?.tenant_id && (
          showTenantSwitch ? (
            <IndicatorDropdown
              icon="lucide:building-2"
              iconColorClass="dark:text-[#00d4ff]"
              label={user.tenant_name || t('tenantSwitch.label')}
              items={user.tenants?.map(t => ({ id: t.tenant_id, name: t.tenant_name })) || []}
              currentId={user.tenant_id}
              onSelect={handleSwitchTenant}
            />
          ) : (
            <IndicatorStatic icon="lucide:building-2" iconColorClass="dark:text-[#00d4ff]" label={user.tenant_name || t('tenantSwitch.label')} />
          )
        )}

        {/* 工作空间 */}
        {user?.tenant_id && !isTenantAdmin && workspaces.length > 0 && (
          showWorkspaceSwitch ? (
            <IndicatorDropdown
              icon="lucide:layout-grid"
              iconColorClass="dark:text-[#a855f7]"
              label={currentWorkspace?.name || t('workspaceSwitch.label')}
              items={workspaces.map(ws => ({ id: ws.id, name: ws.name }))}
              currentId={currentWorkspaceId}
              onSelect={handleSwitchWorkspace}
              selectedBgClass="bg-purple-50 dark:bg-[rgba(168,85,247,0.15)]"
              selectedColorClass="text-purple-600 dark:text-[#a855f7]"
            />
          ) : (
            <IndicatorStatic icon="lucide:layout-grid" iconColorClass="dark:text-[#a855f7]" label={currentWorkspace?.name || t('workspaceSwitch.label')} />
          )
        )}

        {/* 用户菜单 */}
        <Dropdown>
          <Dropdown.Trigger>
            <div className="flex items-center gap-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-[#252540] px-3 py-2 rounded-lg transition-colors">
              <Avatar size="sm" color="accent">
                <Avatar.Fallback>{user?.real_name?.charAt(0) || user?.username?.charAt(0) || 'U'}</Avatar.Fallback>
              </Avatar>
              <span className="text-gray-700 dark:text-[#d0d0e0] text-sm">{user?.real_name || user?.username || '用户'}</span>
              <Icon icon="lucide:chevron-down" width={16} className="text-gray-400 dark:text-[#5a5a7a]" />
            </div>
          </Dropdown.Trigger>
          <Dropdown.Popover>
            <Dropdown.Menu>
              <Dropdown.Item onPress={() => navigate('/profile')}>
                <div className="flex items-center gap-2"><Icon icon="lucide:user" width={16} /><span>{t('userInfo.profile')}</span></div>
              </Dropdown.Item>
              <Dropdown.Item onPress={handleLogout}>
                <div className="flex items-center gap-2 text-gray-500 dark:text-[#f87171]"><Icon icon="lucide:log-out" width={16} /><span>{t('userInfo.logout')}</span></div>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </div>
    </header>
  );
}