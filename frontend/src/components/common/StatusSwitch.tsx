/**
 * 状态开关组件
 * 用于切换启用/禁用状态
 */

import { Switch } from '@heroui/react';

interface StatusSwitchProps {
  /** 当前状态，1=启用，0=禁用 */
  status: number;
  /** 状态变更回调 */
  onChange: (enabled: boolean) => void;
  /** 是否禁用开关 */
  disabled?: boolean;
  /** 无障碍标签 */
  ariaLabel?: string;
}

export function StatusSwitch({ status, onChange, disabled, ariaLabel }: StatusSwitchProps) {
  const isEnabled = status === 1;

  return (
    <Switch isSelected={isEnabled} isDisabled={disabled} onChange={(e) => onChange(e)} aria-label={ariaLabel ?? '状态开关'}>
      <Switch.Control className={isEnabled ? 'bg-green-500' : 'bg-red-500'}>
        <Switch.Thumb className="bg-white" />
      </Switch.Control>
    </Switch>
  );
}