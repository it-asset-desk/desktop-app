import React, { useState, useEffect } from 'react';
import { UserAccount, AppSettings } from '../../types';
import { CENTRAL_SERVER_CONFIG } from '../../config';
import appLogo from '../assets/logo.png';
import { useAlert } from './common/AlertContext';
import { useLoading } from './common/LoadingOverlay';
import { ServerLogsModal } from './common/ServerLogsModal';
import {
  Lock,
  User,
  AlertCircle,
  LogIn,
  Server,
  RefreshCw,
  CheckCircle2,
  Terminal,
  Sun,
  Moon,
} from 'lucide-react';

interface Props {
  onLogin: (user: UserAccount) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
}

export const LoginScreen: React.FC<Props> = ({ onLogin, isDark = false, onToggleTheme }) => {
  const { showError, showSuccess } = useAlert();
  const { showLoading, hideLoading } = useLoading();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState('');
  const [testingServer, setTestingServer] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [serverConnected, setServerConnected] = useState(false);
  const [activeServerUrl, setActiveServerUrl] = useState('');
  const [showLogsModal, setShowLogsModal] = useState(false);

  useEffect(() => {
    const checkServer = async () => {
      try {
        const settings: AppSettings = await window.api.getSettings();
        const currentUrl = settings.serverUrl || CENTRAL_SERVER_CONFIG.DEFAULT_SERVER_URL;
        setServerUrlInput(currentUrl);
        setActiveServerUrl(currentUrl);

        const status = await window.api.getServerStatus();
        setServerConnected(status.connected);
      } catch (err) {
        console.error('Failed to get initial server status:', err);
      }
    };
    checkServer();
  }, []);

  const handleTestAndSaveServer = async () => {
    if (!serverUrlInput.trim()) {
      setServerFeedback({ success: false, message: 'يرجى كتابة عنوان السيرفر أولاً (مثال: http://128.16.7.75:5000)' });
      return;
    }

    setTestingServer(true);
    setServerFeedback(null);

    try {
      let url = serverUrlInput.trim();
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'http://' + url;
      }
      if (url.endsWith('/')) url = url.slice(0, -1);

      const res = await window.api.testServerConnection(url);
      setServerFeedback({ success: res.success, message: res.message });

      if (res.success) {
        setServerConnected(true);
        setActiveServerUrl(url);

        const currentSettings: AppSettings = await window.api.getSettings();
        await window.api.saveSettings({
          ...currentSettings,
          serverUrl: url,
        });
        showSuccess('تم تحديث السيرفر', 'تم حفظ وتأكيد الاتصال بالسيرفر المركزي بنجاح');
      } else {
        setServerConnected(false);
        showError('فشل الاتصال بالسيرفر', res.message, {
          label: 'عرض سجل الأخطاء',
          onClick: () => setShowLogsModal(true),
        });
      }
    } catch (err: any) {
      const msg = `تعذر الاتصال بالسيرفر: ${err.message}`;
      setServerFeedback({ success: false, message: msg });
      setServerConnected(false);
      showError('خطأ غير متوقع', msg);
    } finally {
      setTestingServer(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('يرجى إدخال اسم المستخدم وكلمة المرور.');
      return;
    }

    setLoading(true);
    setError(null);
    showLoading('جاري التحقق من بيانات الحساب مع السيرفر المركزي...');

    try {
      const user = await window.api.login({ username: username.trim(), password });
      if (!user) {
        const invalidMsg = 'اسم المستخدم أو كلمة المرور غير صحيحة على خادم قاعدة البيانات.';
        setError(invalidMsg);
        showError('فشل تسجيل الدخول', invalidMsg);
        setLoading(false);
        hideLoading();
        return;
      }
      showSuccess(`مرحباً بك ${user.name}`, 'تم تسجيل الدخول بنجاح عبر السيرفر المركزي');
      onLogin(user);
    } catch (err: any) {
      const errMsg = err.message || 'تعذر الاتصال بخادم قاعدة البيانات المركزي.';
      setError(errMsg);
      showError(
        'خطأ في الاتصال بالسيرفر',
        errMsg,
        {
          label: 'عرض سجل الأخطاء',
          onClick: () => setShowLogsModal(true),
        }
      );
    } finally {
      setLoading(false);
      hideLoading();
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col" dir="rtl">
      {/* Minimal Top Bar */}
      <header
        className="px-6 py-3 flex items-center justify-between border-b"
        style={{
          backgroundColor: 'var(--topbar-bg)',
          color: 'var(--topbar-fg)',
          borderColor: 'var(--topbar-border)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded bg-white p-1 flex items-center justify-center overflow-hidden">
            <img src={appLogo} alt="شعار النظام" className="w-full h-full object-contain" />
          </div>
          <span className="font-bold text-sm flex items-center gap-1.5">
            <span>عُهدة</span>
            <span className="text-[#C9BEB2] font-normal">·</span>
            <span className="font-mono text-xs tracking-wide text-[#C9BEB2]">Ohda</span>
          </span>
        </div>

        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-white/15 hover:bg-white/10 text-xs text-[#E5DDD3] cursor-pointer"
          >
            {isDark ? <Sun size={13} /> : <Moon size={13} />}
            <span>{isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}</span>
          </button>
        )}
      </header>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-slate-800 border border-slate-700 rounded-md p-7">
          <div className="mb-6 pb-4 border-b border-slate-700">
            <h1 className="text-xl font-extrabold text-slate-100">تسجيل الدخول</h1>
            <p className="text-xs text-slate-400 mt-1">
              قاعدة البيانات المركزية — إدارة وملصقات صيانة الأجهزة
            </p>
          </div>

          {/* Server Connection Row */}
          <div className="mb-5 p-3 rounded border border-slate-700 bg-slate-900/60">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    serverConnected ? 'bg-emerald-600' : 'bg-rose-600'
                  }`}
                />
                <div>
                  <span className="font-semibold text-slate-200 block">
                    {serverConnected ? 'السيرفر المركزي متصل' : 'السيرفر المركزي غير متصل'}
                  </span>
                  {activeServerUrl && (
                    <span className="text-[11px] text-slate-400 font-mono block" dir="ltr">
                      {activeServerUrl}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {!serverConnected && (
                  <button
                    type="button"
                    onClick={() => setShowLogsModal(true)}
                    className="text-[11px] px-2 py-1 rounded border border-slate-600 text-slate-300 hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Terminal size={11} />
                    <span>السجل</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowServerConfig(!showServerConfig)}
                  className="text-[11px] px-2.5 py-1 rounded border border-slate-600 text-slate-200 hover:bg-slate-700 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Server size={12} />
                  <span>{showServerConfig ? 'إغلاق' : 'ضبط السيرفر'}</span>
                </button>
              </div>
            </div>

            {showServerConfig && (
              <div className="mt-3 pt-3 border-t border-slate-700 space-y-2.5">
                <div>
                  <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                    عنوان السيرفر على الشبكة (IP / URL):
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="http://128.16.7.75:5000"
                      value={serverUrlInput}
                      onChange={e => setServerUrlInput(e.target.value)}
                      className="flex-1 bg-slate-800 border border-slate-600 focus:border-emerald-600 rounded px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleTestAndSaveServer}
                      disabled={testingServer}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3 py-1.5 rounded text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RefreshCw size={12} className={testingServer ? 'animate-spin' : ''} />
                      <span>اتصال وحفظ</span>
                    </button>
                  </div>
                </div>

                {serverFeedback && (
                  <div
                    className={`p-2 rounded text-[11px] flex items-center gap-2 border ${
                      serverFeedback.success
                        ? 'bg-emerald-950 border-emerald-800 text-emerald-300'
                        : 'bg-rose-950/20 border-rose-700 text-rose-500'
                    }`}
                  >
                    {serverFeedback.success ? (
                      <CheckCircle2 size={13} className="shrink-0" />
                    ) : (
                      <AlertCircle size={13} className="shrink-0" />
                    )}
                    <span>{serverFeedback.message}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="mb-5 p-3 rounded border border-rose-700/50 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowLogsModal(true)}
                className="text-[11px] underline shrink-0"
              >
                عرض السجل
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <User size={13} className="text-emerald-600" />
                <span>اسم المستخدم</span>
              </label>
              <input
                type="text"
                autoFocus
                dir="ltr"
                placeholder="admin"
                className="w-full h-10 bg-slate-900 border border-slate-600 rounded px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-600 transition-colors"
                value={username}
                onChange={e => setUsername(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Lock size={13} className="text-emerald-600" />
                <span>كلمة المرور</span>
              </label>
              <input
                type="password"
                dir="ltr"
                placeholder="••••••••"
                className="w-full h-10 bg-slate-900 border border-slate-600 rounded px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-600 transition-colors"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded flex items-center justify-center gap-2 transition-colors disabled:opacity-50 text-sm cursor-pointer"
            >
              <LogIn size={16} />
              <span>{loading ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}</span>
            </button>
          </form>
        </div>
      </div>

      <ServerLogsModal
        isOpen={showLogsModal}
        onClose={() => setShowLogsModal(false)}
        serverUrl={activeServerUrl}
      />
    </div>
  );
};
