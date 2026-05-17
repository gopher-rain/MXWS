/**
 * 页面标题组件
 * 用于列表页面顶部展示模块名称和描述
 */

import { Icon } from '@iconify/react';

interface PageHeaderProps {
  /** 标题 */
  title: string;
  /** 图标名称 */
  icon?: string;
  /** 图标颜色类名 */
  iconColor?: string;
  /** 描述文字 */
  description?: string;
  /** 右侧操作区域 */
  actions?: React.ReactNode;
}

export function PageHeader({ title, icon, iconColor, description, actions }: PageHeaderProps) {
  const resolvedIconColor = iconColor ?? 'text-indigo-600 dark:text-[#818cf8]';

  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        {icon && <Icon icon={icon} width={24} className={resolvedIconColor} />}
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-[#f0f0f5]">{title}</h1>
          {description && <p className="text-sm text-gray-500 dark:text-[#9090a0] mt-1">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}