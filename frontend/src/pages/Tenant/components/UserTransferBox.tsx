/**
 * 用户分配穿梭框组件
 */

import { useState } from 'react';
import { Button, Select, ListBox } from '@heroui/react';
import { Icon } from '@iconify/react';
import { EmptyState } from '@/components/common';
import { UserTransferBoxProps } from '../types';

export function UserTransferBox({ allItems, selectedIds, onSelectedChange, roles, userRoles, onRoleChange, defaultRoleId }: UserTransferBoxProps) {
  const [leftSelectedIds, setLeftSelectedIds] = useState<string[]>([]);
  const [rightSelectedIds, setRightSelectedIds] = useState<string[]>([]);

  const availableItems = allItems.filter(item => !selectedIds.includes(item.id));
  const selectedItems = allItems.filter(item => selectedIds.includes(item.id));

  const moveToRight = () => {
    leftSelectedIds.forEach(userId => {
      if (!userRoles[userId] && defaultRoleId) onRoleChange(userId, defaultRoleId);
    });
    onSelectedChange([...selectedIds, ...leftSelectedIds]);
    setLeftSelectedIds([]);
  };

  const moveToLeft = () => {
    onSelectedChange(selectedIds.filter(id => !rightSelectedIds.includes(id)));
    setRightSelectedIds([]);
  };

  const moveAllToRight = () => {
    allItems.forEach(item => {
      if (!selectedIds.includes(item.id) && !userRoles[item.id] && defaultRoleId) onRoleChange(item.id, defaultRoleId);
    });
    onSelectedChange(allItems.map(item => item.id));
    setLeftSelectedIds([]);
  };

  const moveAllToLeft = () => {
    onSelectedChange([]);
    setRightSelectedIds([]);
  };

  return (
    <div className="flex gap-4 items-stretch">
      {/* 左侧 - 所有用户 */}
      <div className="flex-1 border border-gray-200 dark:border-[#3a3a5a] rounded-lg bg-gray-50 dark:bg-[#1a1a2e]">
        <div className="px-3 py-2 bg-gray-100 dark:bg-[#252540] border-b border-gray-200 dark:border-[#3a3a5a] rounded-t-lg flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700 dark:text-[#d0d0e0]">所有用户</span>
          <span className="text-xs text-gray-500 dark:text-[#9090a0]">{availableItems.length} 人</span>
        </div>
        <div className="p-2 min-h-[200px] max-h-[300px] overflow-y-auto">
          {availableItems.length === 0 ? (
            <EmptyState message="暂无可用用户" />
          ) : (
            <div className="space-y-1">
              {availableItems.map(item => (
                <div
                  key={item.id}
                  onClick={() => setLeftSelectedIds(leftSelectedIds.includes(item.id) ? leftSelectedIds.filter(id => id !== item.id) : [...leftSelectedIds, item.id])}
                  className={`px-3 py-2 rounded cursor-pointer flex items-center gap-2 transition-all ${
                    leftSelectedIds.includes(item.id)
                      ? 'bg-blue-100 border border-blue-300 dark:bg-[rgba(0,212,255,0.2)] dark:border-[rgba(0,212,255,0.5)]'
                      : 'bg-white dark:bg-[#151528] border border-gray-100 dark:border-[#3a3a5a] hover:bg-blue-50 dark:hover:bg-[rgba(0,212,255,0.1)]'
                  }`}
                >
                  <Icon icon={leftSelectedIds.includes(item.id) ? 'lucide:check-square' : 'lucide:square'} width={16} className={leftSelectedIds.includes(item.id) ? 'text-blue-600 dark:text-[#00d4ff]' : 'text-gray-400 dark:text-[#5a5a7a]'} />
                  <span className={leftSelectedIds.includes(item.id) ? 'text-blue-700 dark:text-[#00d4ff] font-medium' : 'text-gray-700 dark:text-[#d0d0e0]'}>{item.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 中间 - 操作按钮 */}
      <div className="flex flex-col gap-2 justify-center">
        <Button variant="outline" size="sm" isDisabled={availableItems.length === 0} onPress={moveAllToRight}><Icon icon="lucide:chevrons-right" width={16} /></Button>
        <Button variant="outline" size="sm" isDisabled={leftSelectedIds.length === 0} onPress={moveToRight}><Icon icon="lucide:chevron-right" width={16} /></Button>
        <Button variant="outline" size="sm" isDisabled={rightSelectedIds.length === 0} onPress={moveToLeft}><Icon icon="lucide:chevron-left" width={16} /></Button>
        <Button variant="outline" size="sm" isDisabled={selectedItems.length === 0} onPress={moveAllToLeft}><Icon icon="lucide:chevrons-left" width={16} /></Button>
      </div>

      {/* 右侧 - 已分配用户 */}
      <div className="flex-1 border border-gray-200 dark:border-[#3a3a5a] rounded-lg bg-white dark:bg-[#151528]">
        <div className="px-3 py-2 bg-green-50 dark:bg-[rgba(52,211,153,0.15)] border-b border-green-200 dark:border-[rgba(52,211,153,0.3)] rounded-t-lg flex items-center justify-between">
          <span className="text-sm font-medium text-green-700 dark:text-[#34d399]">已分配用户</span>
          <span className="text-xs text-green-500 dark:text-[#34d399]">{selectedItems.length} 人</span>
        </div>
        <div className="p-2 min-h-[200px] max-h-[300px] overflow-y-auto">
          {selectedItems.length === 0 ? (
            <EmptyState message="暂无已分配用户" />
          ) : (
            <div className="space-y-1">
              {selectedItems.map(item => (
                <div
                  key={item.id}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('[data-hero-select]')) return;
                    setRightSelectedIds(rightSelectedIds.includes(item.id) ? rightSelectedIds.filter(id => id !== item.id) : [...rightSelectedIds, item.id]);
                  }}
                  className={`px-3 py-2 rounded cursor-pointer flex items-center justify-between gap-2 transition-all ${
                    rightSelectedIds.includes(item.id)
                      ? 'bg-green-100 border border-green-300 dark:bg-[rgba(52,211,153,0.2)] dark:border-[rgba(52,211,153,0.5)]'
                      : 'bg-gray-50 dark:bg-[#1a1a2e] border border-gray-100 dark:border-[#3a3a5a] hover:bg-green-50 dark:hover:bg-[rgba(52,211,153,0.1)]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon icon={rightSelectedIds.includes(item.id) ? 'lucide:check-square' : 'lucide:square'} width={16} className={rightSelectedIds.includes(item.id) ? 'text-green-600 dark:text-[#34d399]' : 'text-gray-400 dark:text-[#5a5a7a]'} />
                    <span className={rightSelectedIds.includes(item.id) ? 'text-green-700 dark:text-[#34d399] font-medium' : 'text-gray-700 dark:text-[#d0d0e0]'}>{item.name}</span>
                  </div>
                  <div data-hero-select className="w-[130px] shrink-0">
                    <Select className="h-6 text-xs" value={userRoles[item.id] || defaultRoleId} onChange={(value) => onRoleChange(item.id, value as string | null)}>
                      <Select.Trigger className="h-6 min-h-6 px-2 py-0 text-xs flex items-center"><Select.Value className="text-xs" /><Select.Indicator className="size-3" /></Select.Trigger>
                      <Select.Popover>
                        <ListBox>
                          {roles.map(r => (<ListBox.Item key={r.id} id={r.id} textValue={r.name}><span className="text-xs">{r.name}</span><ListBox.ItemIndicator /></ListBox.Item>))}
                        </ListBox>
                      </Select.Popover>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}