import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Alert, CloseButton } from '@heroui/react';
import { Icon } from '@iconify/react';

interface Toast {
  id: number;
  message: string;
  status: 'success' | 'danger' | 'warning' | 'accent';
}

interface ToastContextValue {
  showToast: (message: string, status?: 'success' | 'danger' | 'warning' | 'accent') => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, status: 'success' | 'danger' | 'warning' | 'accent' = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, status }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Container */}
      <div className="fixed top-4 right-4 z-[100] space-y-2 max-w-sm">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const iconMap = {
    success: 'lucide:check-circle',
    danger: 'lucide:x-circle',
    warning: 'lucide:alert-triangle',
    accent: 'lucide:info',
  };

  return (
    <Alert status={toast.status} className="shadow-lg animate-slide-in">
      <Alert.Indicator>
        <Icon icon={iconMap[toast.status]} width={18} />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title className="text-sm">{toast.message}</Alert.Title>
      </Alert.Content>
      <CloseButton onPress={onClose} />
    </Alert>
  );
}