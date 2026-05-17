/**
 * 租户管理页面
 *
 * 功能：
 * - 租户列表展示（分页）
 * - 创建/编辑/删除租户
 * - 启用/禁用租户
 * - 配置租户用户和菜单权限
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Spinner, Modal, useOverlayState, Pagination, Tabs } from '@heroui/react';
import { Icon } from '@iconify/react';
import { Tenant } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { MetricCard, StatusSwitch, SearchInput, StatusFilterGroup, EmptyState, DeleteConfirmModal } from '@/components/common';
import { ActionButtons, TenantDetailView, UserTransferBox, TenantForm, MenuPermissionPanel } from './components';
import { useTenantList, useTenantForm, useTenantDetail, useTenantConfig } from './hooks';

export function TenantListPage() {
  const { t } = useTranslation('tenant');
  const { t: tCommon } = useTranslation('common');
  const { user } = useAuth();
  const isSuperAdmin = !user?.tenant_id;

  // Hooks
  const {
    tenants,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchTenants,
    handleEnable,
    handleDisable,
    handleDelete,
  } = useTenantList();

  const {
    formData,
    setFormData,
    formLoading,
    initForm,
    submitForm,
  } = useTenantForm();

  const {
    detailLoading,
    detailData,
    fetchDetail,
    clearDetail,
  } = useTenantDetail();

  const {
    configLoading,
    configData,
    defaultRoleId,
    fetchConfig,
    updateUserRole,
    updateSelectedUsers,
    toggleMenu,
    submitUsersConfig,
    submitMenusConfig,
  } = useTenantConfig();

  // 弹窗状态
  const modalState = useOverlayState();
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);

  const configModalState = useOverlayState();
  const [configTenant, setConfigTenant] = useState<Tenant | null>(null);
  const [activeTab, setActiveTab] = useState<string>('users');

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTenant, setDeleteTenant] = useState<Tenant | null>(null);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');

  // 弹窗操作
  const openModal = async (mode: 'create' | 'edit' | 'view', tenant?: Tenant) => {
    setModalMode(mode);
    setCurrentTenant(tenant || null);
    if (mode !== 'view') {
      initForm(mode, tenant);
    }

    if (mode === 'view' && tenant) {
      fetchDetail(tenant.id);
    } else {
      clearDetail();
    }
    modalState.open();
  };

  const closeModal = () => {
    modalState.close();
    if (modalMode === 'create' || modalMode === 'edit') {
      fetchTenants();
    }
  };

  const openConfigModal = async (tenant: Tenant) => {
    setConfigTenant(tenant);
    setActiveTab('users');
    await fetchConfig(tenant.id);
    configModalState.open();
  };

  const closeConfigModal = () => {
    configModalState.close();
  };

  // CRUD 操作
  const handleCreate = () => openModal('create');
  const handleView = (tenant: Tenant) => openModal('view', tenant);
  const handleEdit = (tenant: Tenant) => openModal('edit', tenant);
  const handleConfig = (tenant: Tenant) => openConfigModal(tenant);
  const handleDeleteClick = (tenant: Tenant) => {
    setDeleteTenant(tenant);
    setDeleteConfirmName('');
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTenant) return;
    const success = await handleDelete(deleteTenant.id);
    if (success) {
      setIsDeleteModalOpen(false);
    }
  };

  // 表单提交
  const handleFormSubmit = async () => {
    const success = await submitForm(modalMode as 'create' | 'edit', currentTenant?.id);
    if (success) {
      closeModal();
    }
  };

  // 配置提交
  const handleConfigSubmit = async () => {
    if (!configTenant) return;
    const success = activeTab === 'users'
      ? await submitUsersConfig(configTenant.id)
      : await submitMenusConfig(configTenant.id);
    if (success) {
      closeConfigModal();
    }
  };

  // 渲染
  return (
    <div className="space-y-4">
      {/* 指标层 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label={t('metrics.total')} value={metrics.total} icon="lucide:building-2" iconBgColor="bg-blue-100" iconColor="text-blue-600" />
        <MetricCard label={tCommon('metrics.enabled')} value={metrics.enabled} icon="lucide:check-circle" iconBgColor="bg-green-100" iconColor="text-green-600" valueColor="text-green-600" />
        <MetricCard label={tCommon('metrics.disabled')} value={metrics.disabled} icon="lucide:pause-circle" iconBgColor="bg-red-100" iconColor="text-red-600" valueColor="text-red-600" />
      </div>

      {/* 检索层 */}
      <Card className="bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)]">
        <Card.Content className="p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1">
              <SearchInput
                value={searchKeyword}
                onChange={updateSearchKeyword}
                onKeyDown={(e) => e.key === 'Enter' && fetchTenants()}
                onBlur={fetchTenants}
              />
              <StatusFilterGroup
                value={statusFilter}
                onChange={setStatusFilter}
                labels={[tCommon('status.all'), tCommon('status.enabled'), tCommon('status.disabled')]}
                activeColor="blue"
              />
            </div>
            {isSuperAdmin && (
              <Button variant="primary" size="sm" className="bg-blue-500 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 dark:shadow-[0_0_15px_rgba(0,212,255,0.3)] hover:bg-blue-600" onPress={handleCreate}>
                <Icon icon="lucide:plus" width={16} />
                <span>{tCommon('actions.create')}{t('title').replace('管理', '')}</span>
              </Button>
            )}
          </div>
        </Card.Content>
      </Card>

      {/* 列表层 */}
      <Card className="bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)]">
        <Card.Content className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12"><Spinner size="lg" /></div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 dark:bg-[#1a1a2e] border-b border-gray-100 dark:border-[#3a3a5a]">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.tenantName')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.tenantCode')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.description')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.userCount')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.status')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.createTime')}</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#2a2a45]">
                    {tenants?.items.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-8 text-center"><EmptyState message={tCommon('empty.noTenants')} /></td></tr>
                    ) : tenants?.items.map((tenant) => (
                      <tr key={tenant.id} className="hover:bg-gray-50/50 dark:hover:bg-[rgba(26,26,46,0.5)] transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 dark:from-cyan-500 dark:to-blue-600 flex items-center justify-center text-white font-medium text-sm">
                              {tenant.name?.charAt(0) || '租'}
                            </div>
                            <span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{tenant.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-[#d0d0e0]">{tenant.code}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-[#9090a0] max-w-xs truncate">{tenant.description || '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-[#d0d0e0]">{tenant.current_users}/{tenant.max_users}</td>
                        <td className="px-4 py-3">
                          <StatusSwitch
                            status={tenant.status}
                            onChange={(enabled) => enabled ? handleEnable(tenant) : handleDisable(tenant)}
                            disabled={!isSuperAdmin}
                          />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-[#9090a0]">{new Date(tenant.created_at).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-right">
                          <ActionButtons
                            onView={() => handleView(tenant)}
                            onEdit={() => handleEdit(tenant)}
                            onConfig={() => handleConfig(tenant)}
                            onDelete={() => handleDeleteClick(tenant)}
                            isSuperAdmin={isSuperAdmin}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {tenants && tenants.total > 0 && (
                <div className="flex items-center px-4 py-3 border-t border-gray-100 dark:border-[#2a2a45]">
                  <Pagination size="sm">
                    <Pagination.Summary className="dark:text-[#9090a0]">{tCommon('pagination.total', { count: tenants.total })}</Pagination.Summary>
                    <Pagination.Content>
                      <Pagination.Item>
                        <Pagination.Previous isDisabled={page === 1} onPress={() => setPage(page - 1)}>
                          <Pagination.PreviousIcon />
                        </Pagination.Previous>
                      </Pagination.Item>
                      {Array.from({ length: Math.min(5, tenants.total_pages) }, (_, i) =>
                        page <= 3 ? i + 1 : page >= tenants.total_pages - 2 ? tenants.total_pages - 4 + i : page - 2 + i
                      ).map((pageNum) => (
                        <Pagination.Item key={pageNum}>
                          <Pagination.Link isActive={page === pageNum} onPress={() => setPage(pageNum)} className={page === pageNum ? 'dark:bg-[#00d4ff] dark:text-white' : ''}>
                            {pageNum}
                          </Pagination.Link>
                        </Pagination.Item>
                      ))}
                      {tenants.total_pages > 5 && page < tenants.total_pages - 2 && (
                        <Pagination.Item><Pagination.Ellipsis /></Pagination.Item>
                      )}
                      <Pagination.Item>
                        <Pagination.Next isDisabled={page === tenants.total_pages} onPress={() => setPage(page + 1)}>
                          <Pagination.NextIcon />
                        </Pagination.Next>
                      </Pagination.Item>
                    </Pagination.Content>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </Card.Content>
      </Card>

      {/* 租户弹窗 */}
      <Modal.Backdrop isOpen={modalState.isOpen} onOpenChange={modalState.setOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className={`${modalMode === 'view' ? 'max-w-3xl' : 'max-w-lg'} bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]`}>
            {modalMode === 'view' ? (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">租户详情</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-4">
                  {detailLoading ? (
                    <div className="flex items-center justify-center py-8"><Spinner size="lg" /></div>
                  ) : currentTenant && (
                    <TenantDetailView tenant={currentTenant} users={detailData.users} menus={detailData.menus} />
                  )}
                </Modal.Body>
              </>
            ) : (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">
                    {modalMode === 'create' ? '新建租户' : '编辑租户'}
                  </Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-5">
                  <TenantForm mode={modalMode as 'create' | 'edit'} formData={formData} onChange={setFormData} />
                </Modal.Body>
                <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
                  <Button variant="primary" size="sm" className="bg-blue-500 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 dark:shadow-[0_0_15px_rgba(0,212,255,0.3)] hover:bg-blue-600" onPress={handleFormSubmit}>
                    {formLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* 租户配置弹窗 */}
      <Modal.Backdrop isOpen={configModalState.isOpen} onOpenChange={configModalState.setOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-3xl bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
              <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">
                租户设置{configTenant && <span className="text-sm text-gray-500 dark:text-[#9090a0] ml-1">({configTenant.name})</span>}
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body className="px-6 py-4">
              {configLoading ? (
                <div className="flex items-center justify-center py-8"><Spinner size="lg" /></div>
              ) : (
                <Tabs selectedKey={activeTab} onSelectionChange={(key) => setActiveTab(key as string)}>
                  <Tabs.ListContainer>
                    <Tabs.List aria-label="租户设置" className="gap-4">
                      <Tabs.Tab id="users">用户管理<Tabs.Indicator /></Tabs.Tab>
                      <Tabs.Tab id="menus">菜单权限<Tabs.Indicator /></Tabs.Tab>
                    </Tabs.List>
                  </Tabs.ListContainer>
                  <Tabs.Panel id="users" className="pt-4">
                    <UserTransferBox
                      allItems={configData.allUsers.map(u => ({ id: u.id, name: u.real_name }))}
                      selectedIds={configData.tenantUserIds}
                      onSelectedChange={updateSelectedUsers}
                      roles={configData.tenantRoles}
                      userRoles={configData.userRoles}
                      onRoleChange={updateUserRole}
                      defaultRoleId={defaultRoleId}
                    />
                  </Tabs.Panel>
                  <Tabs.Panel id="menus" className="pt-4">
                    <MenuPermissionPanel
                      menus={configData.allMenus}
                      selectedIds={configData.selectedMenuIds}
                      onToggle={toggleMenu}
                    />
                  </Tabs.Panel>
                </Tabs>
              )}
            </Modal.Body>
            <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
              <Button variant="primary" size="sm" className="bg-blue-500 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 dark:shadow-[0_0_15px_rgba(0,212,255,0.3)] hover:bg-blue-600" onPress={handleConfigSubmit}>
                {configLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* 删除确认弹窗 */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        itemName={deleteTenant?.name || ''}
        itemType="租户"
        onConfirm={confirmDelete}
        loading={false}
        confirmName={deleteConfirmName}
        onConfirmNameChange={setDeleteConfirmName}
      />
    </div>
  );
}