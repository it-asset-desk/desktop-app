import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X, ExternalLink } from 'lucide-react';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

export interface AlertAction {
  label: string;
  onClick: () => void;
}

export interface AlertItem {
  id: string;
  type: AlertType;
  title: string;
  message?: string;
  duration?: number; // ms, 0 means permanent until dismissed
  action?: AlertAction;
}

interface AlertContextType {
  showAlert: (alert: Omit<AlertItem, 'id'>) => string;
  showSuccess: (title: string, message?: string, duration?: number) => string;
  showError: (title: string, message?: string, action?: AlertAction, duration?: number) => string;
  showWarning: (title: string, message?: string, duration?: number) => string;
  showInfo: (title: string, message?: string, duration?: number) => string;
  dismissAlert: (id: string) => void;
  clearAllAlerts: () => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

export const AlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  const dismissAlert = useCallback((id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  }, []);

  const clearAllAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  const showAlert = useCallback(
    ({ type, title, message, duration = 4500, action }: Omit<AlertItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const newAlert: AlertItem = { id, type, title, message, duration, action };

      setAlerts(prev => [newAlert, ...prev.slice(0, 4)]); // Keep at most 5 toasts

      if (duration > 0) {
        setTimeout(() => {
          dismissAlert(id);
        }, duration);
      }

      return id;
    },
    [dismissAlert]
  );

  const showSuccess = useCallback(
    (title: string, message?: string, duration = 4000) => {
      return showAlert({ type: 'success', title, message, duration });
    },
    [showAlert]
  );

  const showError = useCallback(
    (title: string, message?: string, action?: AlertAction, duration = 7000) => {
      return showAlert({ type: 'error', title, message, duration, action });
    },
    [showAlert]
  );

  const showWarning = useCallback(
    (title: string, message?: string, duration = 5000) => {
      return showAlert({ type: 'warning', title, message, duration });
    },
    [showAlert]
  );

  const showInfo = useCallback(
    (title: string, message?: string, duration = 4000) => {
      return showAlert({ type: 'info', title, message, duration });
    },
    [showAlert]
  );

  return (
    <AlertContext.Provider
      value={{
        showAlert,
        showSuccess,
        showError,
        showWarning,
        showInfo,
        dismissAlert,
        clearAllAlerts,
      }}
    >
      {children}

      {/* Floating Alert Container (Top Center / RTL) */}
      <div
        className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-3 w-full max-w-lg px-4 pointer-events-none"
        dir="rtl"
      >
        {alerts.map(alert => (
          <AlertToast key={alert.id} alert={alert} onDismiss={() => dismissAlert(alert.id)} />
        ))}
      </div>
    </AlertContext.Provider>
  );
};

export const useAlert = () => {
  const ctx = useContext(AlertContext);
  if (!ctx) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return ctx;
};

// --- Single Alert Toast Component ---
const AlertToast: React.FC<{ alert: AlertItem; onDismiss: () => void }> = ({ alert, onDismiss }) => {
  const { type, title, message, action, duration = 4500 } = alert;

  const styleConfig = {
    success: {
      border: 'border-emerald-500/40',
      bg: 'bg-slate-900/95',
      glow: 'shadow-emerald-950/40',
      iconColor: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      barColor: 'bg-emerald-500',
      Icon: CheckCircle2,
    },
    error: {
      border: 'border-rose-500/50',
      bg: 'bg-slate-900/95',
      glow: 'shadow-rose-950/50',
      iconColor: 'text-rose-400',
      badgeBg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      barColor: 'bg-rose-500',
      Icon: AlertCircle,
    },
    warning: {
      border: 'border-amber-500/40',
      bg: 'bg-slate-900/95',
      glow: 'shadow-amber-950/40',
      iconColor: 'text-amber-400',
      badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      barColor: 'bg-amber-500',
      Icon: AlertTriangle,
    },
    info: {
      border: 'border-cyan-500/40',
      bg: 'bg-slate-900/95',
      glow: 'shadow-cyan-950/40',
      iconColor: 'text-cyan-400',
      badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      barColor: 'bg-cyan-500',
      Icon: Info,
    },
  }[type];

  const { Icon } = styleConfig;

  return (
    <div
      className={`pointer-events-auto relative overflow-hidden flex flex-col rounded-2xl border backdrop-blur-xl ${styleConfig.border} ${styleConfig.bg} shadow-2xl ${styleConfig.glow} p-4 transition-all duration-300 animate-in fade-in slide-in-from-top-4`}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div
          className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${styleConfig.badgeBg} border`}
        >
          <Icon className={`w-5 h-5 ${styleConfig.iconColor}`} />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-bold text-sm text-slate-100 tracking-tight leading-tight">{title}</h4>
            <button
              onClick={onDismiss}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/80 transition-colors shrink-0"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {message && (
            <p className="text-xs text-slate-300 mt-1 leading-relaxed break-words whitespace-pre-line font-medium">
              {message}
            </p>
          )}

          {action && (
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => {
                  action.onClick();
                  onDismiss();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <span>{action.label}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Countdown Progress Bar */}
      {duration > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-800/60 overflow-hidden">
          <div
            className={`h-full ${styleConfig.barColor}`}
            style={{
              animation: `shrinkWidth ${duration}ms linear forwards`,
            }}
          />
        </div>
      )}

      <style>{`
        @keyframes shrinkWidth {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
};
