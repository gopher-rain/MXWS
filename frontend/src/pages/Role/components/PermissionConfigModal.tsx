/**
 * 权限配置弹窗组件
 */

import { Modal, Button, Spinner } from '@heroui/react';
import { Icon } from '@iconify/react';
import { PermissionConfigModalProps, MODULE_NAMES, MODULE_ICONS } from '../types';
import { PermissionCheckbox } from './PermissionCheckbox';

export function PermissionConfigModal({ isOpen, roleName, permissions, selectedIds, loading, onClose, onSubmit, onTogglePermission, onToggleModule, onSelectAll, onClearAll }: PermissionConfigModalProps) {
  // 按模块分组权限
  const groupedPermissions = permissions.reduce((acc, perm) => {
    if (!acc[perm.module]) acc[perm.module] = [];
    acc[perm.module].push(perm);
    return acc;
  }, {} as Record<string, typeof permissions>);

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
      <Modal.Container>
        <Modal.Dialog className="max-w-2xl bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
          <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
            <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">
              配置权限<span className="text-sm text-gray-500 dark:text-[#9090a0] ml-1">({roleName})</span>
            </Modal.Heading>
          </Modal.Header>
          <Modal.Body className="px-6 py-4 max-h-[60vh] overflow-y-auto">
            <div className="flex gap-2 mb-4">
              <Button variant="ghost" size="sm" onPress={onSelectAll}>
                <Icon icon="lucide:check-square" width={16} />全选
              </Button>
              <Button variant="ghost" size="sm" onPress={onClearAll}>
                <Icon icon="lucide:x-square" width={16} />清空
              </Button>
            </div>
            <div className="space-y-3">
              {Object.entries(groupedPermissions).map(([module, perms]) => {
                const selectedCount = perms.filter(p => selectedIds.includes(p.id)).length;
                const totalCount = perms.length;
                const isAllSelected = selectedCount === totalCount;
                const isIndeterminate = selectedCount > 0 && selectedCount < totalCount;
                return (
                  <div key={module} className="bg-gray-50 dark:bg-[#1a1a2e] rounded-lg p-3 border border-gray-100 dark:border-[#3a3a5a]">
                    <label className="flex items-center gap-2 cursor-pointer mb-2">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        ref={(el) => { if (el) el.indeterminate = isIndeterminate; }}
                        onChange={(e) => onToggleModule(module, e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 dark:border-[#3a3a5a]"
                      />
                      <Icon icon={MODULE_ICONS[module] || 'lucide:list'} width={16} className="text-gray-500 dark:text-[#818cf8]" />
                      <h4 className="font-semibold text-gray-900 dark:text-[#f0f0f5]">{MODULE_NAMES[module] || module}</h4>
                      <span className="text-xs text-gray-400 dark:text-[#606080] ml-auto">{selectedCount}/{totalCount}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {perms.map(perm => (
                        <PermissionCheckbox
                          key={perm.id}
                          permission={perm}
                          checked={selectedIds.includes(perm.id)}
                          onChange={(checked) => onTogglePermission(perm.id, checked)}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Modal.Body>
          <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
            <Button variant="primary" size="sm" className="bg-purple-500 dark:bg-gradient-to-r dark:from-purple-500 dark:to-indigo-600 dark:shadow-[0_0_15px_rgba(168,85,247,0.3)] hover:bg-purple-600" onPress={onSubmit}>
              {loading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />保存</span>}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}