/**
 * 删除确认弹窗组件
 * 需输入名称确认的删除操作弹窗
 */

import { Modal, Button, Spinner } from '@heroui/react';
import { Icon } from '@iconify/react';

interface DeleteConfirmModalProps {
  /** 是否打开 */
  isOpen: boolean;
  /** 打开状态变更回调 */
  onOpenChange: (open: boolean) => void;
  /** 待删除项目名称（用于显示和确认输入） */
  itemName: string;
  /** 项目类型名称，如 '租户'、'用户' */
  itemType: string;
  /** 确认删除回调 */
  onConfirm: () => void;
  /** 是否正在加载 */
  loading?: boolean;
  /** 用户输入的确认名称 */
  confirmName: string;
  /** 确认名称变更回调 */
  onConfirmNameChange: (name: string) => void;
}

export function DeleteConfirmModal({ isOpen, onOpenChange, itemName, itemType, onConfirm, loading, confirmName, onConfirmNameChange }: DeleteConfirmModalProps) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
      <Modal.Container>
        <Modal.Dialog className="max-w-md bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
          <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
            <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">确认删除</Modal.Heading>
          </Modal.Header>
          <Modal.Body className="px-6 py-4 space-y-4">
            <p className="text-gray-600 dark:text-[#d0d0e0]">
              此操作将永久删除{itemType} <span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{itemName}</span>，且不可恢复。
            </p>
            <p className="text-gray-600 dark:text-[#d0d0e0]">
              请输入{itemType}名称 <span className="font-medium text-gray-900 dark:text-[#f0f0f5]">{itemName}</span> 以确认删除：
            </p>
            <input
              type="text"
              value={confirmName}
              onChange={(e) => onConfirmNameChange(e.target.value)}
              placeholder={`请输入${itemType}名称`}
              className="w-full px-3 py-2 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-lg text-sm text-gray-900 dark:text-[#f0f0f5] focus:outline-none focus:ring-2 focus:ring-red-500 dark:focus:ring-[#f87171] focus:bg-white dark:focus:bg-[#252540]"
            />
          </Modal.Body>
          <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
            <Button variant="danger" size="sm" isDisabled={confirmName !== itemName} onPress={onConfirm}>
              {loading ? (
                <Spinner color="current" size="sm" />
              ) : (
                <span className="flex items-center gap-1">
                  <Icon icon="lucide:trash-2" width={16} />
                  确认删除
                </span>
              )}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}