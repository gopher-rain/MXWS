/**
 * 信息字段组件
 */

import { Icon } from '@iconify/react';
import { InfoFieldProps } from '../types';

export function InfoField({ label, value, editable, onEdit }: InfoFieldProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-[#3a3a5a] last:border-b-0">
      <div>
        <label className="text-sm text-gray-500 dark:text-[#9090a0]">{label}</label>
        <p className="text-gray-900 dark:text-[#f0f0f5] mt-1">{value || '-'}</p>
      </div>
      {editable && (
        <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-[#252540] transition-colors">
          <Icon icon="lucide:edit" width={16} className="text-gray-500 dark:text-[#818cf8] hover:text-gray-700 dark:hover:text-[#00d4ff]" />
        </button>
      )}
    </div>
  );
}