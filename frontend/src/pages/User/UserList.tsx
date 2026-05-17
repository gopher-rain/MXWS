/**
 * 用户管理页面
 *
 * 功能：
 * - 用户列表展示（分页）
 * - 创建/编辑/删除用户
 * - 启用/禁用用户
 * - 重置密码
 * - 租户管理员添加用户到租户
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Button, Spinner, Modal, useOverlayState } from '@heroui/react';
import { Icon } from '@iconify/react';
import { User } from '@/types';
import { MetricCard, StatusSwitch, PaginationBar, DeleteConfirmModal, SearchInput, StatusFilterGroup, EmptyState } from '@/components/common';
import { ActionButtons, UserDetailView, UserForm, UserAssignTransferBox } from './components';
import { useUserList, useUserForm, useUserAssign } from './hooks';

export function UserListPage() {
  const { t } = useTranslation('user');
  const { t: tCommon } = useTranslation('common');

  // Hooks
  const {
    users,
    loading,
    metrics,
    page,
    searchKeyword,
    statusFilter,
    canCreate,
    canEdit,
    canDelete,
    canEnable,
    canDisable,
    canResetPassword,
    canAssignUser,
    setPage,
    setStatusFilter,
    updateSearchKeyword,
    fetchUsers,
    handleEnable,
    handleDisable,
    handleDelete,
    handleResetPassword,
  } = useUserList();

  const {
    formData,
    setFormData,
    formLoading,
    initForm,
    submitForm,
    clearForm,
  } = useUserForm();

  const {
    availableUsers,
    assignedUsers,
    leftSelectedIds,
    rightSelectedIds,
    assignLoading,
    toAddUserIds,
    toRemoveUserIds,
    hasChanges,
    setLeftSelectedIds,
    setRightSelectedIds,
    fetchAssignData,
    moveToRight,
    moveToLeft,
    moveAllToRight,
    moveAllToLeft,
    submitAssign,
  } = useUserAssign();

  // 弹窗状态
  const modalState = useOverlayState();
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState('');

  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [resetLoading, setResetLoading] = useState(false);

  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);

  // 弹窗操作
  const openModal = (mode: 'create' | 'edit' | 'view', user?: User) => {
    setModalMode(mode);
    setCurrentUser(user || null);
    if (mode !== 'view') {
      initForm(mode, user);
    }
    modalState.open();
  };

  const closeModal = () => {
    modalState.close();
    clearForm();
    setCurrentUser(null);
    if (modalMode === 'create' || modalMode === 'edit') {
      fetchUsers();
    }
  };

  const openAssignModal = async () => {
    await fetchAssignData();
    setIsAssignModalOpen(true);
  };

  const closeAssignModal = () => {
    setIsAssignModalOpen(false);
    fetchUsers();
  };

  // CRUD 操作
  const handleCreate = () => openModal('create');
  const handleView = (user: User) => openModal('view', user);
  const handleEdit = (user: User) => openModal('edit', user);
  const handleDeleteClick = (user: User) => {
    setDeleteUser(user);
    setDeleteConfirmName('');
    setIsDeleteModalOpen(true);
  };
  const handleResetPasswordClick = (user: User) => {
    setResetUser(user);
    setIsResetModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteUser) return;
    setDeleteLoading(true);
    const success = await handleDelete(deleteUser.id);
    if (success) {
      setIsDeleteModalOpen(false);
      setDeleteUser(null);
    }
    setDeleteLoading(false);
  };

  const confirmResetPassword = async () => {
    if (!resetUser) return;
    setResetLoading(true);
    const success = await handleResetPassword(resetUser.id);
    if (success) {
      setIsResetModalOpen(false);
    }
    setResetLoading(false);
  };

  // 表单提交
  const handleFormSubmit = async () => {
    if (modalMode === 'view') return;
    const success = await submitForm(modalMode, currentUser?.id);
    if (success) {
      closeModal();
    }
  };

  // 分配提交
  const handleAssignSubmit = async () => {
    const success = await submitAssign();
    if (success) {
      closeAssignModal();
    }
  };

  // 渲染
  return (
    <div className="space-y-4">
      {/* 指标层 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard label={t('metrics.total')} value={metrics.total} icon="lucide:users" iconBgColor="bg-cyan-100" iconColor="text-cyan-600" />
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
                onKeyDown={(e) => e.key === 'Enter' && fetchUsers()}
                onBlur={fetchUsers}
              />
              <StatusFilterGroup
                value={statusFilter}
                onChange={setStatusFilter}
                activeColor="cyan"
              />
            </div>
            {canCreate && (
              <Button variant="primary" size="sm" className="bg-cyan-500 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 dark:shadow-[0_0_15px_rgba(34,211,238,0.3)] hover:bg-cyan-600" onPress={handleCreate}>
                <Icon icon="lucide:plus" width={16} />
                <span>{tCommon('actions.create')}{t('title').replace('管理', '')}</span>
              </Button>
            )}
            {canAssignUser && (
              <Button variant="outline" size="sm" onPress={openAssignModal}>
                <Icon icon="lucide:user-plus" width={16} />
                <span>添加用户</span>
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
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">用户名</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">用户编号</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">姓名</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">邮箱</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">手机</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">状态</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-600 dark:text-[#a0a0b0]">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#2a2a45]">
                    {users?.items.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-8 text-center"><EmptyState message="暂无用户数据" /></td></tr>
                    ) : users?.items.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50/50 dark:hover:bg-[rgba(26,26,46,0.5)] transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-500 dark:from-cyan-500 dark:to-blue-600 flex items-center justify-center text-white font-medium text-sm">
                              {user.real_name?.charAt(0) || user.username?.charAt(0) || 'U'}
                            </div>
                            <span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{user.username}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-[#d0d0e0]">{user.user_no || '-'}</td>
                        <td className="px-4 py-3 text-gray-700 dark:text-[#d0d0e0]">{user.real_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-[#9090a0]">{user.email || '-'}</td>
                        <td className="px-4 py-3 text-sm text-gray-500 dark:text-[#9090a0]">{user.phone || '-'}</td>
                        <td className="px-4 py-3">
                          <StatusSwitch
                            status={user.status}
                            onChange={(enabled) => enabled ? handleEnable(user) : handleDisable(user)}
                            disabled={!(user.status === 1 ? canDisable : canEnable)}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <ActionButtons
                            user={user}
                            canEdit={canEdit}
                            canDelete={canDelete}
                            canResetPassword={canResetPassword}
                            onView={() => handleView(user)}
                            onEdit={() => handleEdit(user)}
                            onResetPassword={() => handleResetPasswordClick(user)}
                            onDelete={() => handleDeleteClick(user)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {users && users.total > 0 && (
                <PaginationBar page={page} totalPages={users.total_pages} total={users.total} onChange={setPage} />
              )}
            </>
          )}
        </Card.Content>
      </Card>

      {/* 用户弹窗 */}
      <Modal.Backdrop isOpen={modalState.isOpen} onOpenChange={modalState.setOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-lg bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            {modalMode === 'view' ? (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">用户详情</Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-4">
                  {currentUser && <UserDetailView user={currentUser} />}
                </Modal.Body>
              </>
            ) : (
              <>
                <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                  <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">
                    {modalMode === 'create' ? '新建用户' : '编辑用户'}
                  </Modal.Heading>
                </Modal.Header>
                <Modal.Body className="px-6 py-4">
                  <UserForm data={formData} onChange={setFormData} />
                </Modal.Body>
                <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
                  <Button variant="primary" size="sm" className="bg-cyan-500 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 dark:shadow-[0_0_15px_rgba(34,211,238,0.3)] hover:bg-cyan-600" onPress={handleFormSubmit}>
                    {formLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
                  </Button>
                </Modal.Footer>
              </>
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* 添加用户弹窗 */}
      <Modal.Backdrop isOpen={isAssignModalOpen} onOpenChange={setIsAssignModalOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-3xl bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
              <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">添加用户到当前租户</Modal.Heading>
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
              {hasChanges && !assignLoading && (
                <p className="text-sm text-blue-600 dark:text-[#00d4ff] mt-3">
                  {toAddUserIds.length > 0 && `将添加 ${toAddUserIds.length} 个用户`}
                  {toAddUserIds.length > 0 && toRemoveUserIds.length > 0 && '，'}
                  {toRemoveUserIds.length > 0 && `将移除 ${toRemoveUserIds.length} 个用户`}
                </p>
              )}
            </Modal.Body>
            <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
              <Button variant="primary" size="sm" className="bg-cyan-500 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 dark:shadow-[0_0_15px_rgba(34,211,238,0.3)] hover:bg-cyan-600" isDisabled={!hasChanges || assignLoading} onPress={handleAssignSubmit}>
                {assignLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>

      {/* 删除确认弹窗 */}
      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        itemName={deleteUser?.username || ''}
        itemType="用户"
        onConfirm={confirmDelete}
        loading={deleteLoading}
        confirmName={deleteConfirmName}
        onConfirmNameChange={setDeleteConfirmName}
      />

      {/* 重置密码确认弹窗 */}
      {isResetModalOpen && resetUser && (
        <Modal.Backdrop isOpen={isResetModalOpen} onOpenChange={setIsResetModalOpen} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
          <Modal.Container>
            <Modal.Dialog className="max-w-sm bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
              <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
                <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">确认重置密码</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="px-6 py-4">
                <p className="text-gray-600 dark:text-[#d0d0e0]">
                  确定要重置用户 "<span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{resetUser.real_name}</span>" 的密码吗？
                </p>
              </Modal.Body>
              <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end gap-2">
                <Button variant="ghost" size="sm" onPress={() => setIsResetModalOpen(false)}>
                  <Icon icon="lucide:x" width={16} />取消
                </Button>
                <Button variant="primary" size="sm" className="dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600" onPress={confirmResetPassword}>
                  {resetLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:lock-reset" width={16} />确认</span>}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      )}
    </div>
  );
}