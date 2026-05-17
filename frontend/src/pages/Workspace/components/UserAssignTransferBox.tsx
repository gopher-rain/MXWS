/**
 * 用户分配穿梭框组件
 */

import { Button } from '@heroui/react';
import { Icon } from '@iconify/react';
import { UserAssignTransferBoxProps } from '../types';

export function UserAssignTransferBox({
  availableUsers,
  assignedUsers,
  leftSelectedIds,
  rightSelectedIds,
  onLeftSelectedChange,
  onRightSelectedChange,
  onMoveToRight,
  onMoveToLeft,
  onMoveAllToRight,
  onMoveAllToLeft,
}: UserAssignTransferBoxProps) {
  const handleLeftClick = (userId: string) => {
    if (leftSelectedIds.includes(userId)) {
      onLeftSelectedChange(leftSelectedIds.filter(id => id !== userId));
    } else {
      onLeftSelectedChange([...leftSelectedIds, userId]);
    }
  };

  const handleRightClick = (userId: string) => {
    if (rightSelectedIds.includes(userId)) {
      onRightSelectedChange(rightSelectedIds.filter(id => id !== userId));
    } else {
      onRightSelectedChange([...rightSelectedIds, userId]);
    }
  };

  return (
    <div className="flex gap-4 items-stretch">
      {/* 左侧 - 可分配用户 */}
      <div className="flex-1 border border-gray-200 dark:border-[#3a3a5a] rounded-lg bg-gray-50 dark:bg-[#1a1a2e]">
        <div className="px-3 py-2 bg-gray-100 dark:bg-[#252540] border-b border-gray-200 dark:border-[#3a3a5a] rounded-t-lg flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700 dark:text-[#d0d0e0]">可分配用户</span>
          <span className="text-xs text-gray-500 dark:text-[#9090a0]">{availableUsers.length} 人</span>
        </div>
        <div className="p-2 min-h-[200px] max-h-[300px] overflow-y-auto">
          {availableUsers.length === 0 ? (
            <div className="text-center py-8 text-gray-400 dark:text-[#606080] text-sm">暂无可分配用户</div>
          ) : (
            <div className="space-y-1">
              {availableUsers.map(u => (
                <div
                  key={u.id}
                  onClick={() => handleLeftClick(u.id)}
                  className={`px-3 py-2 rounded cursor-pointer flex items-center gap-2 transition-all ${
                    leftSelectedIds.includes(u.id)
                      ? 'bg-blue-100 border border-blue-300 dark:bg-[rgba(0,212,255,0.2)] dark:border-[rgba(0,212,255,0.5)]'
                      : 'bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] hover:bg-blue-50 dark:hover:bg-[rgba(0,212,255,0.1)]'
                  }`}
                >
                  <Icon
                    icon={leftSelectedIds.includes(u.id) ? 'lucide:check-square' : 'lucide:square'}
                    width={16}
                    className={leftSelectedIds.includes(u.id) ? 'text-blue-600 dark:text-[#00d4ff]' : 'text-gray-400 dark:text-[#5a5a7a]'}
                  />
                  <span className={leftSelectedIds.includes(u.id) ? 'text-blue-700 font-medium dark:text-[#00d4ff]' : 'text-gray-700 dark:text-[#d0d0e0]'}>
                    {u.real_name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 中间 - 操作按钮 */}
      <div className="flex flex-col gap-2 justify-center">
        <Button variant="outline" size="sm" isDisabled={availableUsers.length === 0} onPress={onMoveAllToRight}>
          <Icon icon="lucide:chevrons-right" width={16} />
        </Button>
        <Button variant="outline" size="sm" isDisabled={leftSelectedIds.length === 0} onPress={onMoveToRight}>
          <Icon icon="lucide:chevron-right" width={16} />
        </Button>
        <Button variant="outline" size="sm" isDisabled={rightSelectedIds.length === 0} onPress={onMoveToLeft}>
          <Icon icon="lucide:chevron-left" width={16} />
        </Button>
        <Button variant="outline" size="sm" isDisabled={assignedUsers.length === 0} onPress={onMoveAllToLeft}>
          <Icon icon="lucide:chevrons-left" width={16} />
        </Button>
      </div>

      {/* 右侧 - 已分配用户 */}
      <div className="flex-1 border border-gray-200 dark:border-[#3a3a5a] rounded-lg bg-white dark:bg-[#1a1a2e]">
        <div className="px-3 py-2 bg-green-50 dark:bg-[rgba(16,185,129,0.15)] border-b border-green-200 dark:border-[rgba(16,185,129,0.3)] rounded-t-lg flex items-center justify-between">
          <span className="text-sm font-medium text-green-700 dark:text-[#34d399]">已分配用户</span>
          <span className="text-xs text-green-500 dark:text-[#10b981]">{assignedUsers.length} 人</span>
        </div>
        <div className="p-2 min-h-[200px] max-h-[300px] overflow-y-auto">
          {assignedUsers.length === 0 ? (
            <div className="text-center py-8 text-gray-400 dark:text-[#606080] text-sm">暂无已分配用户</div>
          ) : (
            <div className="space-y-1">
              {assignedUsers.map(u => (
                <div
                  key={u.id}
                  onClick={() => handleRightClick(u.id)}
                  className={`px-3 py-2 rounded cursor-pointer flex items-center gap-2 transition-all ${
                    rightSelectedIds.includes(u.id)
                      ? 'bg-blue-100 border border-blue-300 dark:bg-[rgba(0,212,255,0.2)] dark:border-[rgba(0,212,255,0.5)]'
                      : 'bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] hover:bg-blue-50 dark:hover:bg-[rgba(0,212,255,0.1)]'
                  }`}
                >
                  <Icon
                    icon={rightSelectedIds.includes(u.id) ? 'lucide:check-square' : 'lucide:square'}
                    width={16}
                    className={rightSelectedIds.includes(u.id) ? 'text-blue-600 dark:text-[#00d4ff]' : 'text-gray-400 dark:text-[#5a5a7a]'}
                  />
                  <span className={rightSelectedIds.includes(u.id) ? 'text-blue-700 font-medium dark:text-[#00d4ff]' : 'text-gray-700 dark:text-[#d0d0e0]'}>
                    {u.real_name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}