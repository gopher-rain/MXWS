/**
 * 个人设置模块类型定义
 */

// 信息字段 Props
export interface InfoFieldProps {
  label: string;
  value?: string;
  editable?: boolean;
  onEdit?: () => void;
}

// 设置卡片 Props
export interface SettingCardProps {
  title: string;
  icon: string;
  iconColor: string;
  children: React.ReactNode;
}

// 表单字段 Props
export interface FormFieldProps {
  label: string;
  required?: boolean;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}

// 编辑表单数据
export interface EditFormData {
  real_name: string;
  email: string;
  phone: string;
}

// 密码表单数据
export interface PasswordFormData {
  new_password: string;
  confirm_password: string;
}