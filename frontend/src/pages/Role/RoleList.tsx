/**
 * 角色管理页面
 *
 * 功能：
 * - 角色列表展示（分页）
 * - 创建/编辑/删除角色
 * - 启用/禁用角色
 * - 配置角色权限
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Spinner, Modal, useOverlayState } from '@heroui/react';
import { Icon } from '@iconify/react';
import { Role } from '@/types';
import { MetricCard, StatusSwitch, PaginationBar, DeleteConfirmModal, SearchInput, StatusFilterGroup, EmptyState } from '@/components/common';
import { ActionButtons, RoleDetailView, RoleForm, PermissionConfigModal } from './components';
import { useRoleList, useRoleForm, useRolePermissions } from './hooks';

export function RoleListPage() {
  const { t } = useTranslation('role');
  const { t: tCommon } = useTranslation('common');

  // Hooks
  const {
    roles,
    permissions,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    canCreate,
    canEdit,
    canDelete,
    canConfigPermissions,
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchRoles,
    handleEnable,
    handleDisable,
    handleDelete,
  } = useRoleList();

  const {
    formData,
    setFormData,
    formLoading,
    initForm,
    submitForm,
    clearForm,
  } = useRoleForm();

  const {
    selectedPermIds,
    permLoading,
    fetchRolePermissions,
    togglePermission,
    toggleModule,
    selectAll,
    clearAll,
    submitPermissions,
  } = useRolePermissions(permissions);

  // 弹窗状态
  const modalState = useOverlayState();
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [currentRole, setCurrentRole] = useState<Role | null>(null);

  const [isPermModalOpen, setIsPermModalOpen] = useState(false);
  const [permRole, setPermRole] = useState<Role | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteRole, setDeleteRole] = useState<Role | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');

  // 弹窗操作
  const openModal = (mode: 'create' | 'edit' | 'view', role?: Role) => {
    setModalMode(mode);
    setCurrentRole(role || null);
    if (mode !== 'view') {
      initForm(mode, role);
    }
    modalState.open();
  };

  const closeModal = () => {
    modalState.close();
    clearForm();
    setCurrentRole(null);
    if (modalMode === 'create' || modalMode === 'edit') {
      fetchRoles();
    }
  };

  const openPermModal = async (role: Role) => {
    setPermRole(role);
    await fetchRolePermissions(role.id);
    setIsPermModalOpen(true);
  };

  const closePermModal = () => {
    setIsPermModalOpen(false);
    setPermRole(null);
  };

  // CRUD 操作
  const handleCreate = () => openModal('create');
  const handleView = (role: Role) => openModal('view', role);
  const handleEdit = (role: Role) => openModal('edit', role);
  const handleConfigPermissions = (role: Role) => openPermModal(role);
  const handleDeleteClick = (role: Role) => {
    setDeleteRole(role);
    setDeleteConfirmName('');
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteRole) return;
    setDeleteLoading(true);
    const success = await handleDelete(deleteRole.id);
    if (success) {
      setIsDeleteModalOpen(false);
      setDeleteRole(null);
    }
    setDeleteLoading(false);
  };

  // 表单提交
  const handleFormSubmit = async () => {
    if (modalMode === 'view') return;
    const success = await submitForm(modalMode, currentRole?.id);
    if (success) {
      closeModal();
    }
  };

  // 权限提交
  const handlePermSubmit = async () => {
    if (!permRole) return;
    const success = await submitPermissions(permRole.id);
    if (success) {
      closePermModal();
    }
  };

  // 渲染
  return (
    <div className="space-y-4">
      {/* 指标层 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label={t('metrics.total')} value={metrics.total} icon="lucide:key" iconBgColor="bg-purple-100" iconColor="text-purple-600" />
        <MetricCard label={tCommon('metrics.enabled')} value={metrics.enabled} icon="lucide:check-circle" iconBgColor="bg-green-100" iconColor="text-green-600" valueColor="text-green-600" />
        <MetricCard label={tCommon('metrics.disabled')} value={metrics.disabled} icon="lucide:pause-circle" iconBgColor="bg-red-100" iconColor="text-red-600" valueColor="text-red-600" />
      </div>

      {/* 检索+功能层 */}
      <Card className="bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] dark:shadow-[0_0_20px_rgba(99,102,241,0.08)]">
        <Card.Content className="p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 flex-1">
              <SearchInput
                value={searchKeyword}
                onChange={updateSearchKeyword}
                onKeyDown={(e) => e.key === 'Enter' && fetchRoles()}
                onBlur={fetchRoles}
              />
              <StatusFilterGroup
                value={statusFilter}
                onChange={setStatusFilter}
                activeColor="purple"
              />
            </div>
            {canCreate && (
              <Button variant="primary" size="sm" className="bg-purple-500 dark:bg-gradient-to-r dark:from-purple-500 dark:to-indigo-600 dark:shadow-[0_0_15px_rgba(168,85,247,0.3)] hover:bg-purple-600" onPress={handleCreate}>
                <Icon icon="lucide:plus" width={16} />
                <span>{tCommon('actions.create')}{t('title').replace('权限', '').replace('管理', '')}</span>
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
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.roleName')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.roleCode')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.description')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.status')}</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.createTime')}</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">{tCommon('table.actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#2a2a45]">
                    {roles?.items.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-8 text-center"><EmptyState message={tCommon('empty.noRoles')} /></td></tr>
                    ) : roles?.items.map((role) => (
                      <tr key={role.id} className="hover:bg-gray-50/50 dark:hover:bg-[rgba(26,26,46,0.5)] transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 dark:from-purple-500 dark:to-indigo-600 flex items-center justify-center text-white font-medium text-sm">
                              {role.name?.charAt(0) || '角'}
                            </div>
                            <span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{role.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-[#d0d0e0]">{role.code}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-[#9090a0] max-w-xs truncate">{role.description || '-'}</td>
                        <td className="px-4 py-3">
                          <StatusSwitch
                            status={role.status}
                            onChange={(enabled) => enabled ? handleEnable(role) : handleDisable(role)}
                          />
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-[#9090a0]">{new Date(role.created_at).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-right">
                          <ActionButtons
                            canEdit={canEdit}
                            canDelete={canDelete}
                            canConfigPermissions={canConfigPermissions}
                            onView={() => handleView(role)}
                            onEdit={() => handleEdit(role)}
                            onConfigPermissions={() => handleConfigPermissions(role)}
                            onDelete={() => handleDeleteClick(role)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {roles && roles.total > 0 && (
                <PaginationBar page={page} totalPages={roles.total_pages} total={roles.total} onChange={setPage} />
              )}
            </>
          )}
        </Card.Content>
      </Card>

      {/* 角色弹窗 */}
      <Modal.Backdrop isOpen={modalState.isOpen} onOpenChange={modalState.setOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-lg bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            {modalMode === 'view' ? (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">角色详情</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-4">
                  {currentRole && <RoleDetailView role={currentRole} />}
                </Modal.Body>
              </>
            ) : (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">
                    {modalMode === 'create' ? '新建角色' : '编辑角色'}
                  </Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-4">
                  <RoleForm mode={modalMode} data={formData} onChange={setFormData} role={currentRole} />
                </Modal.Body>
                <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
                  <Button variant="primary" size="sm" className="bg-purple-500 dark:bg-gradient-to-r dark:from-purple-500 dark:to-indigo-600 dark:shadow-[0_0_15px_rgba(168,85,247,0.3)] hover:bg-purple-600" onPress={handleFormSubmit}>
                    {formLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* 权限配置弹窗 */}
      <PermissionConfigModal
        isOpen={isPermModalOpen}
        roleName={permRole?.name || ''}
        permissions={permissions}
        selectedIds={selectedPermIds}
        loading={permLoading}
        onClose={closePermModal}
        onSubmit={handlePermSubmit}
        onTogglePermission={togglePermission}
        onToggleModule={toggleModule}
        onSelectAll={selectAll}
        onClearAll={clearAll}
      />

      {/* 删除确认弹窗 */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        itemName={deleteRole?.name || ''}
        itemType="角色"
        onConfirm={confirmDelete}
        loading={deleteLoading}
        confirmName={deleteConfirmName}
        onConfirmNameChange={setDeleteConfirmName}
      />
    </div>
  );
}