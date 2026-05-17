import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Spinner, Modal } from '@heroui/react';
import { Icon } from '@iconify/react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { api } from '@/api/request';
import { useToast } from '@/components/Toast';

export function LoginPage() {
  const { t } = useTranslation('auth');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 修改密码弹窗状态
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pendingUser, setPendingUser] = useState<{ id: string; username: string; real_name: string } | null>(null);

  const { login, user, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // 检查是否已登录且需要修改密码
  useEffect(() => {
    if (user && user.force_change_password) {
      setPendingUser({ id: user.id, username: user.username, real_name: user.real_name });
      setShowPasswordModal(true);
    }
  }, [user]);

  // 登录处理
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(username, password);
      // 检查是否需要强制修改密码
      if (user.force_change_password) {
        setPendingUser({ id: user.id, username: user.username, real_name: user.real_name });
        setShowPasswordModal(true);
      } else {
        navigate('/');
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; detail?: { message?: string } } } };
      const message = axiosErr?.response?.data?.message || axiosErr?.response?.data?.detail?.message || t('error.invalidCredentials');
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // 修改密码处理
  const handlePasswordSubmit = async () => {
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('新密码和确认密码不一致');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('密码长度至少6位');
      return;
    }

    setPasswordLoading(true);

    try {
      await api.auth.forceChangePassword(newPassword);
      showToast('密码修改成功', 'success');
      setShowPasswordModal(false);
      // 清除登录状态
      await logout();
      // 刷新页面让用户重新登录
      window.location.reload();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string; detail?: { message?: string } } } };
      const message = axiosErr?.response?.data?.message || axiosErr?.response?.data?.detail?.message || '密码修改失败';
      setPasswordError(message);
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* 左侧装饰区域 - 霓虹渐变 */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 dark:from-[#1a1a3e] dark:via-[#252560] dark:to-[#2a2a6e] relative overflow-hidden">
        {/* 背景装饰 - 霓虹发光圆 */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-20 w-72 h-72 bg-white/10 dark:bg-cyan-500/20 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-400/20 dark:bg-indigo-500/15 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-indigo-500/30 dark:bg-purple-500/20 rounded-full blur-2xl" />
        </div>

        {/* 内容 */}
        <div className="relative z-10 flex flex-col items-center justify-center w-full p-12 text-white">
          <div className="max-w-md text-center">
            <div className="mb-8">
              <img src="/images/logo.png" alt="Logo" className="w-20 h-20 mx-auto object-contain" />
            </div>
            <h1 className="text-4xl font-bold mb-4 dark:text-[#00d4ff] dark:drop-shadow-[0_0_10px_rgba(0,212,255,0.5)]">{t('platformName')}</h1>
            <p className="text-xl text-blue-100 dark:text-[#818cf8] mb-8">
              {t('platformDesc')}
            </p>
            <div className="grid grid-cols-3 gap-6 text-center">
              <div className="bg-white/10 dark:bg-[rgba(0,212,255,0.1)] backdrop-blur-sm rounded-xl p-4 dark:border dark:border-[#3a3a5a]">
                <Icon icon="lucide:building-2" width={32} className="mb-2 dark:text-[#00d4ff]" />
                <p className="text-sm">多租户管理</p>
              </div>
              <div className="bg-white/10 dark:bg-[rgba(168,85,247,0.1)] backdrop-blur-sm rounded-xl p-4 dark:border dark:border-[#3a3a5a]">
                <Icon icon="lucide:users" width={32} className="mb-2 dark:text-[#a855f7]" />
                <p className="text-sm">用户权限</p>
              </div>
              <div className="bg-white/10 dark:bg-[rgba(129,140,248,0.1)] backdrop-blur-sm rounded-xl p-4 dark:border dark:border-[#3a3a5a]">
                <Icon icon="lucide:network" width={32} className="mb-2 dark:text-[#818cf8]" />
                <p className="text-sm">本体建模</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 右侧登录区域 - 深邃背景 */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gray-50 dark:bg-[#0d0d1a]">
        <div className="w-full max-w-md">
          {/* Logo (移动端显示) */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 rounded-xl mb-4 dark:shadow-[0_0_15px_rgba(0,212,255,0.3)]">
              <img src="/images/logo.png" alt="Logo" className="w-10 h-10 object-contain" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-[#00d4ff]">{t('platformName')}</h1>
            <p className="text-gray-500 dark:text-[#818cf8] mt-2">{t('platformDesc')}</p>
          </div>

          {/* 登录卡片 - 霓虹发光边框 */}
          <div className="bg-white dark:bg-[#151528] rounded-2xl shadow-lg dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] border border-gray-100 dark:border-[#3a3a5a] p-8">
            <div className="lg:block hidden mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-[#f0f0f5]">{t('welcome')}</h2>
              <p className="text-gray-500 dark:text-[#9090a0] mt-1">请输入您的账号信息</p>
            </div>

            {/* 表单 */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 用户名 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-[#a0a0b0] mb-2">
                  {t('form.username')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Icon icon="lucide:user" width={18} className="text-gray-400 dark:text-[#5a5a7a]" />
                  </div>
                  <input
                    type="text"
                    placeholder={t('form.usernamePlaceholder')}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-xl text-gray-900 dark:text-[#f0f0f5] placeholder-gray-400 dark:placeholder-[#606080] focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-[#00d4ff] focus:border-transparent transition-all duration-200 hover:border-gray-300 dark:hover:border-[#5a5a7a]"
                  />
                </div>
              </div>

              {/* 密码 */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-[#a0a0b0] mb-2">
                  {t('form.password')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Icon icon="lucide:lock" width={18} className="text-gray-400 dark:text-[#5a5a7a]" />
                  </div>
                  <input
                    type="password"
                    placeholder={t('form.passwordPlaceholder')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-xl text-gray-900 dark:text-[#f0f0f5] placeholder-gray-400 dark:placeholder-[#606080] focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-[#00d4ff] focus:border-transparent transition-all duration-200 hover:border-gray-300 dark:hover:border-[#5a5a7a]"
                  />
                </div>
              </div>

              {/* 错误提示 - 霓虹红 */}
              {error && (
                <div className="bg-red-50 dark:bg-[rgba(239,68,68,0.15)] border border-red-100 dark:border-[rgba(239,68,68,0.4)] text-red-600 dark:text-[#f87171] px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                  <Icon icon="lucide:alert-circle" width={18} />
                  <span>{error}</span>
                </div>
              )}

              {/* 登录按钮 */}
              <Button
                type="submit"
                variant="primary"
                fullWidth
                size="lg"
                isDisabled={loading || !username || !password}
                className="mt-2"
              >
                {loading ? (
                  <Spinner color="current" size="sm" />
                ) : (
                  <span className="flex items-center gap-2">
                    <Icon icon="lucide:log-in" width={18} />
                    {t('form.login')}
                  </span>
                )}
              </Button>
            </form>
          </div>

          {/* 版权信息 */}
          <div className="text-center text-gray-400 dark:text-[#606080] text-sm mt-6">
            {t('footer.copyright')}
          </div>
        </div>
      </div>

      {/* 修改密码弹窗 */}
      <Modal.Backdrop isOpen={showPasswordModal} onOpenChange={setShowPasswordModal} className="bg-black/40 dark:bg-black/60 backdrop-blur-sm">
        <Modal.Container>
          <Modal.Dialog className="max-w-md bg-white dark:bg-[#151528] rounded-2xl shadow-2xl dark:shadow-[0_0_30px_rgba(99,102,241,0.15)] dark:border dark:border-[#3a3a5a]">
            <Modal.Header className="px-6 pb-4 border-b border-gray-100 dark:border-[#3a3a5a]">
              <Modal.Heading className="text-lg font-semibold text-gray-900 dark:text-[#f0f0f5]">首次登录修改密码</Modal.Heading>
            </Modal.Header>
            <Modal.Body className="px-6 py-4">
              <p className="text-gray-500 dark:text-[#9090a0] mb-4">
                用户 <span className="font-medium text-blue-600 dark:text-[#00d4ff]">{pendingUser?.real_name || pendingUser?.username}</span> 需要修改密码后才能继续使用系统
              </p>

              <div className="space-y-4">
                {/* 新密码 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-[#a0a0b0] mb-2">新密码</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Icon icon="lucide:key" width={18} className="text-gray-400 dark:text-[#5a5a7a]" />
                    </div>
                    <input
                      type="password"
                      placeholder="请输入新密码（至少6位）"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-xl text-gray-900 dark:text-[#f0f0f5] placeholder-gray-400 dark:placeholder-[#606080] focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-[#00d4ff] focus:border-transparent"
                    />
                  </div>
                </div>

                {/* 确认密码 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-[#a0a0b0] mb-2">确认新密码</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Icon icon="lucide:check-circle" width={18} className="text-gray-400 dark:text-[#5a5a7a]" />
                    </div>
                    <input
                      type="password"
                      placeholder="请再次输入新密码"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-[#1a1a2e] border border-gray-200 dark:border-[#3a3a5a] rounded-xl text-gray-900 dark:text-[#f0f0f5] placeholder-gray-400 dark:placeholder-[#606080] focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-[#00d4ff] focus:border-transparent"
                    />
                  </div>
                </div>

                {/* 错误提示 */}
                {passwordError && (
                  <div className="bg-red-50 dark:bg-[rgba(239,68,68,0.15)] border border-red-100 dark:border-[rgba(239,68,68,0.4)] text-red-600 dark:text-[#f87171] px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                    <Icon icon="lucide:alert-circle" width={18} />
                    <span>{passwordError}</span>
                  </div>
                )}
              </div>
            </Modal.Body>
            <Modal.Footer className="px-6 pt-4 border-t border-gray-100 dark:border-[#3a3a5a] flex justify-end">
              <Button variant="primary" size="sm" className="bg-blue-500 dark:bg-gradient-to-r dark:from-cyan-500 dark:to-blue-600 dark:shadow-[0_0_15px_rgba(0,212,255,0.3)]" onPress={handlePasswordSubmit} isDisabled={passwordLoading || !newPassword || !confirmPassword}>
                {passwordLoading ? <Spinner color="current" size="sm" /> : <span className="flex items-center gap-1"><Icon icon="lucide:check" width={16} />确认修改</span>}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}