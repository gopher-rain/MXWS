/**
 * 首页
 *
 * 功能：
 * - 展示欢迎信息
 * - 统计数据展示（根据角色动态显示）
 * - 快捷操作入口
 * - 系统信息展示
 */

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Dropdown, Avatar } from '@heroui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/request';
import { UserWorkspaceSimple } from '@/types';
import { StatCard, WelcomeCard, QuickActionsCard, SystemInfoCard, IndicatorDropdown, IndicatorStatic } from './components';

interface Statistics {
  tenantCount: number | null;
  userCount: number | null;
  workspaceCount: number | null;
}

// 快捷操作配置（带权限过滤）
const QUICK_ACTIONS = [
  { icon: 'lucide:building-2', labelKey: 'menus.tenant', path: '/tenant/list', color: 'blue' as const, permission: 'tenant:list:view', tenantOnly: false },
  { icon: 'lucide:users', labelKey: 'menus.user', path: '/user/list', color: 'cyan' as const, permission: 'user:list:view', tenantOnly: false },
  { icon: 'lucide:key', labelKey: 'menus.role', path: '/role/list', color: 'purple' as const, permission: 'role:list:view', tenantOnly: false },
  { icon: 'lucide:layout-grid', labelKey: 'menus.workspace', path: '/workspace/list', color: 'indigo' as const, permission: 'workspace:list:view', tenantOnly: true },
  { icon: 'lucide:user-cog', labelKey: 'menus.profile', path: '/profile', color: 'orange' as const, permission: undefined, tenantOnly: false },
];

export function HomePage() {
  const { t, i18n } = useTranslation('home');
  const { user, logout, checkPermission, switchTenant } = useAuth();
  const navigate = useNavigate();

  // 工作空间相关状态
  const [workspaces, setWorkspaces] = useState<UserWorkspaceSimple[]>([]);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);

  // 统计数据状态
  const [statistics, setStatistics] = useState<Statistics>({
    tenantCount: null,
    userCount: null,
    workspaceCount: null,
  });

  // 角色判断
  const isSuperAdmin = !user?.tenant_id;
  const isTenantAdmin = user?.tenant_id && user?.roles?.includes('TENANT_ADMIN');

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

  // 获取统计数据
  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        if (isSuperAdmin) {
          const [tenantRes, userRes] = await Promise.all([
            api.tenants.list({ page: 1, page_size: 1 }),
            api.users.list({ page: 1, page_size: 1 }),
          ]);
          setStatistics({ tenantCount: tenantRes.data.total, userCount: userRes.data.total, workspaceCount: null });
        } else if (isTenantAdmin && user?.tenant_id) {
          const [userRes, workspaceRes] = await Promise.all([
            api.users.list({ page: 1, page_size: 1 }),
            api.workspaces.list({ page: 1, page_size: 1 }),
          ]);
          setStatistics({ tenantCount: null, userCount: userRes.data.total, workspaceCount: workspaceRes.data.total });
        }
      } catch (err) {
        console.error('获取统计数据失败:', err);
      }
    };
    fetchStatistics();
  }, [isSuperAdmin, isTenantAdmin, user?.tenant_id]);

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

  // 过滤快捷操作
  const filteredQuickActions = QUICK_ACTIONS.filter((item) => {
    if (!item.permission) return true;
    if (item.tenantOnly && isSuperAdmin) return false;
    if (isSuperAdmin) return true;
    return checkPermission(item.permission);
  });

  // 显示条件
  const showTenantSwitch = user?.tenant_id && user?.tenants?.length > 1;
  const showWorkspaceSwitch = user?.tenant_id && !isTenantAdmin && workspaces.length > 1;
  const currentWorkspace = workspaces.find((ws) => ws.id === currentWorkspaceId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-16">
      {/* Header */}
      <header className="h-16 bg-white dark:bg-[#151528] border-b border-gray-100 dark:border-[#3a3a5a] flex items-center justify-between px-8 fixed top-0 left-0 right-0 z-50 dark:shadow-[0_0_20px_rgba(99,102,241,0.1)]">
        {/* Logo */}
        <div className="flex items-center gap-3">
          <img src="/images/logo.png" alt="Logo" className="w-10 h-10 object-contain" />
          <span className="text-xl font-semibold text-gray-800 dark:text-[#00d4ff] dark:drop-shadow-[0_0_10px_rgba(0,212,255,0.5)]">
            {i18n.language === 'zh-CN' ? '梦溪智源平台' : 'MXWS Platform'}
          </span>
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
                <span className="text-gray-700 dark:text-[#d0d0e0] text-sm">{user?.real_name || user?.username || 'User'}</span>
                <Icon icon="lucide:chevron-down" width={16} className="text-gray-400 dark:text-[#5a5a7a]" />
              </div>
            </Dropdown.Trigger>
            <Dropdown.Popover>
              <Dropdown.Menu>
                <Dropdown.Item onPress={() => navigate('/profile')}>
                  <div className="flex items-center gap-2"><Icon icon="lucide:user" width={16} /><span>{t('userInfo.profile')}</span></div>
                </Dropdown.Item>
                <Dropdown.Item onPress={handleLogout}>
                  <div className="flex items-center gap-2 text-red-600 dark:text-[#f87171]"><Icon icon="lucide:log-out" width={16} /><span>{t('userInfo.logout')}</span></div>
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        </div>
      </header>

      {/* 主内容 */}
      <main className="px-8 py-6">
        <WelcomeCard userName={user?.real_name || 'User'} />

        {/* 统计卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {isSuperAdmin && (
            <StatCard
              label={t('stats.tenantCount')}
              value={statistics.tenantCount ?? '--'}
              icon="lucide:building-2"
              iconBgClass="bg-blue-100 dark:bg-[rgba(0,212,255,0.15)]"
              iconColorClass="text-blue-600 dark:text-[#00d4ff]"
            />
          )}
          {(isSuperAdmin || isTenantAdmin) && (
            <StatCard
              label={t('stats.userCount')}
              value={statistics.userCount ?? '--'}
              icon="lucide:users"
              iconBgClass="bg-cyan-100 dark:bg-[rgba(34,211,238,0.15)]"
              iconColorClass="text-cyan-600 dark:text-[#22d3ee]"
            />
          )}
          {isTenantAdmin && (
            <StatCard
              label={t('stats.workspaceCount')}
              value={statistics.workspaceCount ?? '--'}
              icon="lucide:layout-grid"
              iconBgClass="bg-indigo-100 dark:bg-[rgba(129,140,248,0.15)]"
              iconColorClass="text-indigo-600 dark:text-[#818cf8]"
            />
          )}
          {!isSuperAdmin && !isTenantAdmin && workspaces.length > 0 && (
            <StatCard
              label={t('stats.myWorkspaces')}
              value={workspaces.length}
              icon="lucide:layout-grid"
              iconBgClass="bg-indigo-100 dark:bg-[rgba(129,140,248,0.15)]"
              iconColorClass="text-indigo-600 dark:text-[#818cf8]"
            />
          )}
        </div>

        <QuickActionsCard items={filteredQuickActions} />
        <SystemInfoCard />
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-gray-400 dark:text-[#606080] text-sm">{t('footer.copyright')}</footer>
    </div>
  );
}