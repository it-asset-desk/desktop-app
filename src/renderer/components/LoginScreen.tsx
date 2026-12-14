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
  Database 
} from 'lucide-react';

interface Props {
  onLogin: (user: UserAccount) => void;
}

export const LoginScreen: React.FC<Props> = ({ onLogin }) => {
  const { showError, showSuccess } = useAlert();
  const { showLoading, hideLoading } = useLoading();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Server configuration states
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState('');
  const [testingServer, setTestingServer] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [serverConnected, setServerConnected] = useState(false);
  const [activeServerUrl, setActiveServerUrl] = useState('');
  const [showLogsModal, setShowLogsModal] = useState(false);

  // Check initial server connection on mount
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

        // Save server URL in app settings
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
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4" dir="rtl">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 bg-gradient-to-tr from-emerald-950/20 via-slate-950 to-cyan-950/20 pointer-events-none" />

      <div className="relative w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
        {/* App Logo & Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-white p-2.5 flex items-center justify-center shadow-xl shadow-emerald-900/40 mb-4 border border-emerald-500/30 overflow-hidden">
            <img src={appLogo} alt="شعار النظام" className="w-full h-full object-contain" />
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            منظومة إدارة وملصقات صيانة الأجهزة
          </h1>
          <p className="text-xs text-slate-400 mt-1.5 flex items-center justify-center gap-1.5">
            <Database size={13} className="text-emerald-400" />
            <span>قاعدة البيانات المركزية - ورشة النظم</span>
          </p>
        </div>

        {/* Central Server Connection Banner */}
        <div className="mb-6 p-3 rounded-2xl bg-slate-950/80 border border-slate-800 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  serverConnected
                    ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                    : 'bg-rose-500 shadow-[0_0_8px_#f43f5e] animate-pulse'
                }`}
              />
              <div className="text-right">
                <span className="font-semibold text-slate-200 block text-xs">
                  {serverConnected ? 'السيرفر المركزي متصل 🟢' : 'السيرفر المركزي غير متصل 🔴'}
                </span>
                {activeServerUrl && (
                  <span className="text-[10px] text-slate-400 font-mono block" dir="ltr">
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
                  className="text-[10px] bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold px-2 py-1.5 rounded-lg flex items-center gap-1 border border-rose-500/20 transition-colors"
                  title="عرض سجل الأخطاء"
                >
                  <Terminal size={11} />
                  <span>السجل</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowServerConfig(!showServerConfig)}
                className="text-[11px] bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer border border-slate-700 transition-colors"
              >
                <Server size={12} />
                <span>{showServerConfig ? 'إغلاق' : 'ضبط السيرفر ⚙️'}</span>
              </button>
            </div>
          </div>

          {/* Expandable Server Config Panel */}
          {showServerConfig && (
            <div className="mt-3 pt-3 border-t border-slate-800 space-y-2.5 text-right">
              <div>
                <label className="block text-[11px] text-slate-300 font-semibold mb-1">
                  عنوان السيرفر على الشبكة (IP / URL):
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="مثال: http://128.16.7.75:5000"
                    value={serverUrlInput}
                    onChange={e => setServerUrlInput(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none placeholder:text-slate-600"
                  />
                  <button
                    type="button"
                    onClick={handleTestAndSaveServer}
                    disabled={testingServer}
                    className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors shadow shadow-cyan-900/40"
                  >
                    <RefreshCw size={12} className={testingServer ? 'animate-spin' : ''} />
                    <span>اتصال وحفظ</span>
                  </button>
                </div>
              </div>

              {serverFeedback && (
                <div
                  className={`p-2 rounded-lg text-[11px] flex items-center gap-2 ${
                    serverFeedback.success
                      ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'
                      : 'bg-rose-950/60 border border-rose-800 text-rose-300'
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

              <p className="text-[10px] text-slate-400">
                💡 البرنامج يعمل حصرياً على قاعدة بيانات السيرفر المركزي. تأكد من إدخال عنوان الـ IP الصحيح (مثال: http://128.16.7.75:5000).
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => setShowLogsModal(true)}
              className="text-[11px] underline text-red-300 hover:text-white shrink-0"
            >
              عرض السجل
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <User size={14} className="text-cyan-400" />
              <span>اسم المستخدم</span>
            </label>
            <input
              type="text"
              autoFocus
              dir="ltr"
              placeholder="مثال: admin"
              className="w-full h-11 bg-slate-950 border border-slate-800 rounded-xl px-3.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              value={username}
              onChange={e => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Lock size={14} className="text-cyan-400" />
              <span>كلمة المرور</span>
            </label>
            <input
              type="password"
              dir="ltr"
              placeholder="••••••••"
              className="w-full h-11 bg-slate-950 border border-slate-800 rounded-xl px-3.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 mt-6 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition-all active:scale-[0.99] disabled:opacity-50 text-sm cursor-pointer"
          >
            <LogIn size={18} />
            <span>{loading ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}</span>
          </button>
        </form>
      </div>

      {/* Server Logs Modal */}
      <ServerLogsModal
        isOpen={showLogsModal}
        onClose={() => setShowLogsModal(false)}
        serverUrl={activeServerUrl}
      />
    </div>
  );
};
