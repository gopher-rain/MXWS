/**
 * 工作空间管理页面
 *
 * 功能：
 * - 工作空间列表展示（分页）
 * - 创建/编辑/删除工作空间
 * - 启用/禁用工作空间
 * - 为工作空间分配用户
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Spinner, Modal, useOverlayState } from '@heroui/react';
import { Icon } from '@iconify/react';
import { Workspace } from '@/types';
import { MetricCard, StatusSwitch, PaginationBar, DeleteConfirmModal, SearchInput, StatusFilterGroup, EmptyState } from '@/components/common';
import { ActionButtons, WorkspaceDetailView, WorkspaceForm, UserAssignTransferBox } from './components';
import { useWorkspaceList, useWorkspaceForm, useWorkspaceAssign } from './hooks';

export function WorkspaceListPage() {
  const { t } = useTranslation('workspace');
  const { t: tCommon } = useTranslation('common');

  // Hooks
  const {
    workspaces,
    users,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    canCreate,
    canEdit,
    canDelete,
    canAssignUser,
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchWorkspaces,
    handleEnable,
    handleDisable,
    handleDelete,
  } = useWorkspaceList();

  const {
    formData,
    setFormData,
    formLoading,
    initForm,
    submitForm,
    clearForm,
  } = useWorkspaceForm();

  const {
    availableUsers,
    assignedUsers,
    leftSelectedIds,
    rightSelectedIds,
    assignLoading,
    setLeftSelectedIds,
    setRightSelectedIds,
    fetchWorkspaceUsers,
    moveToRight,
    moveToLeft,
    moveAllToRight,
    moveAllToLeft,
    submitAssign,
  } = useWorkspaceAssign(users);

  // 弹窗状态
  const modalState = useOverlayState();
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteWorkspace, setDeleteWorkspace] = useState<Workspace | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignWorkspace, setAssignWorkspace] = useState<Workspace | null>(null);

  // 弹窗操作
  const openModal = (mode: 'create' | 'edit' | 'view', workspace?: Workspace) => {
    setModalMode(mode);
    setCurrentWorkspace(workspace || null);
    if (mode !== 'view') {
      initForm(mode, workspace);
    }
    modalState.open();
  };

  const closeModal = () => {
    modalState.close();
    clearForm();
    setCurrentWorkspace(null);
    if (modalMode === 'create' || modalMode === 'edit') {
      fetchWorkspaces();
    }
  };

  const openAssignModal = async (workspace: Workspace) => {
    setAssignWorkspace(workspace);
    await fetchWorkspaceUsers(workspace.id);
    setIsAssignModalOpen(true);
  };

  const closeAssignModal = () => {
    setIsAssignModalOpen(false);
    setAssignWorkspace(null);
    fetchWorkspaces();
  };

  // CRUD 操作
  const handleCreate = () => openModal('create');
  const handleView = (workspace: Workspace) => openModal('view', workspace);
  const handleEdit = (workspace: Workspace) => openModal('edit', workspace);
  const handleAssignUsers = (workspace: Workspace) => openAssignModal(workspace);
  const handleDeleteClick = (workspace: Workspace) => {
    setDeleteWorkspace(workspace);
    setDeleteConfirmName('');
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteWorkspace) return;
    setDeleteLoading(true);
    const success = await handleDelete(deleteWorkspace.id);
    if (success) {
      setIsDeleteModalOpen(false);
      setDeleteWorkspace(null);
    }
    setDeleteLoading(false);
  };

  // 表单提交
  const handleFormSubmit = async () => {
    if (modalMode === 'view') return;
    const success = await submitForm(modalMode, currentWorkspace?.id);
    if (success) {
      closeModal();
    }
  };

  // 用户分配提交
  const handleAssignSubmit = async () => {
    if (!assignWorkspace) return;
    const success = await submitAssign(assignWorkspace.id);
    if (success) {
      closeAssignModal();
    }
  };

  // 渲染
  return (
    <div className="space-y-4">
      {/* 指标层 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label={t('metrics.total')} value={metrics.total} icon="lucide:layout-grid" iconBgColor="bg-indigo-100" iconColor="text-indigo-600" />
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
                onKeyDown={(e) => e.key === 'Enter' && fetchWorkspaces()}
                onBlur={fetchWorkspaces}
              />
              <StatusFilterGroup
                value={statusFilter}
                onChange={setStatusFilter}
                activeColor="indigo"
              />
            </div>
            {canCreate && (
              <Button variant="primary" size="sm" className="bg-indigo-500 dark:bg-gradient-to-r dark:from-indigo-500 dark:to-purple-600 dark:shadow-[0_0_15px_rgba(129,140,248,0.3)] hover:bg-indigo-600" onPress={handleCreate}>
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
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">名称</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">编码</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">描述</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">用户数</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">状态</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#2a2a45]">
                    {workspaces?.items.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-8 text-center"><EmptyState message={tCommon('empty.noWorkspaces')} /></td></tr>
                    ) : workspaces?.items.map((workspace) => (
                      <tr key={workspace.id} className="hover:bg-gray-50/50 dark:hover:bg-[rgba(26,26,46,0.5)] transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-teal-500 dark:from-emerald-500 dark:to-teal-600 flex items-center justify-center text-white font-medium text-sm">
                              {workspace.name?.charAt(0) || '工'}
                            </div>
                            <span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{workspace.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-[#d0d0e0]">{workspace.code}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-[#9090a0]">{workspace.description || '-'}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-[#d0d0e0]">{workspace.user_count}</td>
                        <td className="px-4 py-3">
                          <StatusSwitch
                            status={workspace.status}
                            onChange={(enabled) => enabled ? handleEnable(workspace) : handleDisable(workspace)}
                            disabled={!canEdit}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <ActionButtons
                            canEdit={canEdit}
                            canDelete={canDelete}
                            canAssignUser={canAssignUser}
                            onView={() => handleView(workspace)}
                            onEdit={() => handleEdit(workspace)}
                            onAssignUsers={() => handleAssignUsers(workspace)}
                            onDelete={() => handleDeleteClick(workspace)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {workspaces && workspaces.total > 0 && (
                <PaginationBar page={page} totalPages={workspaces.total_pages} total={workspaces.total} onChange={setPage} />
              )}
            </>
          )}
        </Card.Content>
      </Card>

      {/* 工作空间弹窗 */}
      <Modal.Backdrop isOpen={modalState.isOpen} onOpenChange={modalState.setOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-lg bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            {modalMode === 'view' ? (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">工作空间详情</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-4">
                  {currentWorkspace && <WorkspaceDetailView workspace={currentWorkspace} />}
                </Modal.Body>
              </>
            ) : (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">
                    {modalMode === 'create' ? '新建工作空间' : '编辑工作空间'}
                  </Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-4">
                  <WorkspaceForm mode={modalMode} data={formData} onChange={setFormData} />
                </Modal.Body>
                <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
                  <Button variant="primary" size="sm" className="bg-indigo-500 dark:bg-gradient-to-r dark:from-indigo-500 dark:to-purple-600 dark:shadow-[0_0_15px_rgba(129,140,248,0.3)] hover:bg-indigo-600" onPress={handleFormSubmit}>
                    {formLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* 删除确认弹窗 */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        itemName={deleteWorkspace?.name || ''}
        itemType="工作空间"
        onConfirm={confirmDelete}
        loading={deleteLoading}
        confirmName={deleteConfirmName}
        onConfirmNameChange={setDeleteConfirmName}
      />

      {/* 用户分配弹窗 */}
      <Modal.Backdrop isOpen={isAssignModalOpen} onOpenChange={setIsAssignModalOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-2xl bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
              <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">
                分配用户 - {assignWorkspace?.name}
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body className="px-6 py-4">
              {assignLoading ? (
                <div className="flex items-center justify-center py-12"><Spinner size="lg" /></div>
              ) : availableUsers.length === 0 && assignedUsers.length === 0 ? (
                <div className="text-center py-8 text-gray-400 dark:text-[#606080]">暂无可操作的用户</div>
              ) : (
                <UserAssignTransferBox
                  availableUsers={availableUsers}
                  assignedUsers={assignedUsers}
                  leftSelectedIds={leftSelectedIds}
                  rightSelectedIds={rightSelectedIds}
                  onLeftSelectedChange={setLeftSelectedIds}
                  onRightSelectedChange={setRightSelectedIds}
                  onMoveToRight={moveToRight}
                  onMoveToLeft={moveToLeft}
                  onMoveAllToRight={moveAllToRight}
                  onMoveAllToLeft={moveAllToLeft}
                />
              )}
            </Modal.Body>
            <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
              <Button variant="primary" size="sm" className="bg-indigo-500 dark:bg-gradient-to-r dark:from-indigo-500 dark:to-purple-600 dark:shadow-[0_0_15px_rgba(129,140,248,0.3)] hover:bg-indigo-600" onPress={handleAssignSubmit}>
                {assignLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}