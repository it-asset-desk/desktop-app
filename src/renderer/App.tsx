import React, { useState, useEffect, useCallback } from 'react';
import { DeviceRecord, AppSettings, UserAccount } from '../types';
import { NewDeviceForm } from './components/NewDeviceForm';
import { DeviceHistory } from './components/DeviceHistory';
import { SettingsTab } from './components/SettingsTab';
import { UsersTab } from './components/UsersTab';
import { FaultsTab } from './components/FaultsTab';
import { ReportsTab } from './components/ReportsTab';
import { LoginScreen } from './components/LoginScreen';
import { AlertProvider, useAlert } from './components/common/AlertContext';
import { LoadingProvider, useLoading, StartupSplashScreen } from './components/common/LoadingOverlay';
import { ServerLogsModal } from './components/common/ServerLogsModal';
import { useThemeMode } from './utils/useThemeMode';
import {
  PlusCircle,
  History,
  Settings,
  LogOut,
  Users,
  Wrench,
  BarChart3,
  AlertTriangle,
  RefreshCw,
  Terminal,
  Database,
  Sun,
  Moon,
} from 'lucide-react';
import { renderLabelToCanvas, canvasToZPL } from './utils/labelCanvasRenderer';
import appLogo from './assets/logo.png';

const MainAppContent: React.FC = () => {
  const { showError, showSuccess } = useAlert();
  const { showLoading, hideLoading } = useLoading();
  const { isDark, toggleTheme } = useThemeMode();

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem('active_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState<'faults' | 'new' | 'history' | 'reports' | 'settings' | 'users'>('faults');
  const [prefilledSerial, setPrefilledSerial] = useState<string>('');
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    printerName: '',
    darkness: 22,
    speed: 3,
    headerTitle: 'DEVICE SERVICE TAG',
    technicianName: '',
  });

  const [serverStatus, setServerStatus] = useState<{ connected: boolean; url: string; message?: string }>({
    connected: false,
    url: '',
  });
  const [initialLoading, setInitialLoading] = useState(true);
  const [checkingConnection, setCheckingConnection] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  const checkServerStatus = useCallback(async (quiet = false): Promise<boolean> => {
    try {
      const s = await window.api.getServerStatus();
      setServerStatus({ connected: s.connected, url: s.url, message: s.message });
      if (!quiet) {
        if (s.connected) {
          showSuccess('تم الاتصال بالسيرفر', `متصل بقاعدة البيانات المركزية: ${s.url}`);
        } else {
          showError(
            'تعذر الاتصال بالسيرفر المركزي',
            `فشل الوصول إلى (${s.url || 'الخادم'}). تم تسجيل الخطأ في السجل.`,
            { label: 'عرض السجل', onClick: () => setShowLogsModal(true) }
          );
        }
      }
      return s.connected;
    } catch (err: any) {
      setServerStatus(prev => ({ ...prev, connected: false }));
      if (!quiet) {
        showError('خطأ أثناء فحص اتصال السيرفر', err.message || 'انتهت مهلة الاتصال');
      }
      return false;
    }
  }, [showError, showSuccess]);

  const loadData = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setInitialLoading(true);
    } else {
      showLoading('جاري مزامنة البيانات مع السيرفر المركزي...');
    }

    try {
      const [fetchedSettings, sStatus] = await Promise.all([
        window.api.getSettings(),
        window.api.getServerStatus(),
      ]);

      setSettings(fetchedSettings);
      setServerStatus({ connected: sStatus.connected, url: sStatus.url, message: sStatus.message });

      if (sStatus.connected) {
        try {
          const fetchedDevices = await window.api.getDevices();
          setDevices(fetchedDevices || []);
        } catch (fetchErr: any) {
          console.error('Failed to get devices:', fetchErr);
          showError('خطأ في تحميل سجل الأجهزة', fetchErr.message);
        }
      } else {
        setDevices([]);
        if (!isInitial) {
          showError(
            'قاعدة البيانات غير متصلة',
            'البرنامج يعمل بنمط السيرفر المركزي فقط. يرجى التأكد من تشغيل السيرفر.',
            { label: 'عرض سجل الأخطاء', onClick: () => setShowLogsModal(true) }
          );
        }
      }
    } catch (err: any) {
      console.error('loadData error:', err);
      showError('خطأ أثناء تحميل البيانات', err.message || 'حدث خطأ غير متوقع');
    } finally {
      if (isInitial) {
        setInitialLoading(false);
      } else {
        hideLoading();
      }
    }
  }, [showError, showLoading, hideLoading]);

  useEffect(() => {
    loadData(true);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      checkServerStatus(true);
    }, 25000);
    return () => clearInterval(timer);
  }, [checkServerStatus]);

  const handleManualReconnect = async () => {
    setCheckingConnection(true);
    showLoading('جاري إعادة فحص الاتصال بخادم قاعدة البيانات المركزي...');
    try {
      await loadData(false);
    } finally {
      setCheckingConnection(false);
      hideLoading();
    }
  };

  const handleLogin = (user: UserAccount) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('active_user', JSON.stringify(user));
    } catch {}
    loadData(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('active_user');
    } catch {}
    setActiveTab('faults');
  };

  if (initialLoading) {
    return <StartupSplashScreen statusText="جاري الاتصال بقاعدة بيانات السيرفر المركزي..." />;
  }

  if (!currentUser) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} isDark={isDark} onToggleTheme={toggleTheme} />
        <ServerLogsModal
          isOpen={showLogsModal}
          onClose={() => setShowLogsModal(false)}
          serverUrl={serverStatus.url}
        />
      </>
    );
  }

  const isAdmin = currentUser.role === 'admin';
  const effectiveTechName = settings.technicianName || currentUser.name;

  const navItems: Array<{
    key: 'faults' | 'new' | 'history' | 'reports' | 'settings' | 'users';
    label: string;
    icon: React.ReactNode;
    adminOnly?: boolean;
  }> = [
    { key: 'faults', label: 'تذاكر الأعطال', icon: <Wrench size={14} /> },
    { key: 'new', label: 'جهاز جديد', icon: <PlusCircle size={14} /> },
    { key: 'history', label: `سجل الأجهزة (${devices.length})`, icon: <History size={14} /> },
    { key: 'reports', label: 'تقارير العهدة', icon: <BarChart3 size={14} /> },
    { key: 'settings', label: 'الإعدادات', icon: <Settings size={14} />, adminOnly: true },
    { key: 'users', label: 'المستخدمين', icon: <Users size={14} />, adminOnly: true },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans" dir="rtl">
      {/* Warm Espresso Top Bar */}
      <header
        className="sticky top-0 z-50 border-b px-4 sm:px-7 py-2.5"
        style={{
          backgroundColor: 'var(--topbar-bg)',
          color: 'var(--topbar-fg)',
          borderColor: 'var(--topbar-border)',
        }}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Inline Navigation */}
          <div className="flex items-center gap-5 min-w-0 flex-wrap">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 rounded bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img src={appLogo} alt="شعار النظام" className="w-full h-full object-contain" />
              </div>
              <div className="leading-tight">
                <h1 className="font-bold text-sm text-[#F5EFE6] whitespace-nowrap flex items-center gap-1.5">
                  <span>عُهدة</span>
                  <span className="text-[#C9BEB2] font-normal">·</span>
                  <span className="font-mono text-xs tracking-wide text-[#C9BEB2]">Ohda</span>
                </h1>
              </div>
            </div>

            <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {navItems
                .filter(item => !item.adminOnly || isAdmin)
                .map(item => {
                  const active = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => {
                        if (item.key === 'new') setPrefilledSerial('');
                        setActiveTab(item.key);
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'text-[#C9BEB2] hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
            </nav>
          </div>

          {/* Right Controls: Server Status + Theme Toggle + User + Logout */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setShowLogsModal(true)}
              title={
                serverStatus.connected
                  ? `متصل بالسيرفر المركزي: ${serverStatus.url} (عرض السجل)`
                  : `غير متصل بالسيرفر: ${serverStatus.url} (عرض السجل)`
              }
              className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-white/15 hover:bg-white/10 text-[11px] font-mono text-[#E5DDD3] transition-colors cursor-pointer"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  serverStatus.connected ? 'bg-[#52B788]' : 'bg-[#EF4444]'
                }`}
              />
              <span className="hidden md:inline">
                {serverStatus.connected ? 'متصل' : 'غير متصل'}
              </span>
              <Terminal size={11} className="opacity-70" />
            </button>

            <button
              onClick={toggleTheme}
              title={isDark ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-white/15 hover:bg-white/10 text-xs font-medium text-[#E5DDD3] transition-colors cursor-pointer"
            >
              {isDark ? <Sun size={13} /> : <Moon size={13} />}
              <span className="hidden sm:inline">{isDark ? 'فاتح' : 'داكن'}</span>
            </button>

            <span className="text-xs text-[#C9BEB2] hidden lg:inline px-1">
              {currentUser.name} ({isAdmin ? 'مدير' : 'فني'})
            </span>

            <button
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="px-2.5 py-1 rounded border border-white/15 hover:bg-red-700/80 hover:border-red-700 text-[#E5DDD3] hover:text-white transition-colors flex items-center gap-1 text-xs font-medium cursor-pointer"
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean Disconnected Server Notice */}
      {!serverStatus.connected && (
        <div className="bg-[#7F1D1D] text-[#FEF2F2] border-b border-[#991B1B] px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-right">
            <div className="flex items-center gap-2.5">
              <AlertTriangle size={16} className="shrink-0" />
              <div className="text-xs">
                <strong className="font-bold">لا يوجد اتصال بخادم قاعدة البيانات المركزي</strong>{' '}
                <span className="font-mono opacity-85" dir="ltr">
                  ({serverStatus.url || 'http://128.16.7.75:5000'})
                </span>
                <span className="hidden md:inline opacity-90"> — تم إيقاف الحفظ المحلي لحماية تناسق البيانات.</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleManualReconnect}
                disabled={checkingConnection}
                className="px-3 py-1 rounded bg-white text-[#7F1D1D] hover:bg-[#FEE2E2] font-bold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={12} className={checkingConnection ? 'animate-spin' : ''} />
                <span>إعادة المحاولة</span>
              </button>

              <button
                onClick={() => setShowLogsModal(true)}
                className="px-3 py-1 rounded border border-white/30 hover:bg-white/10 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Terminal size={12} />
                <span>سجل الأخطاء</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 p-5 sm:p-7 max-w-7xl mx-auto w-full">
        {activeTab === 'faults' && (
          <FaultsTab
            devices={devices}
            currentUser={currentUser}
            onNavigateToNewDevice={(scannedSerial) => {
              setPrefilledSerial(scannedSerial || '');
              setActiveTab('new');
            }}
            onPrintDeviceLabel={async (device) => {
              try {
                const tempCanvas = document.createElement('canvas');
                renderLabelToCanvas(tempCanvas, device, settings.headerTitle, effectiveTechName);
                const zpl = canvasToZPL(tempCanvas, 1);
                await window.api.printZplDirect(zpl);
                showSuccess('تمت الطباعة بنجاح', `تم إرسال ملصق الجهاز [${device.tag_code || device.serial_number}] للطابعة.`);
              } catch (err: any) {
                console.error('Print label error:', err);
                showError('فشلت الطباعة', err.message);
              }
            }}
          />
        )}

        {activeTab === 'new' && (
          <NewDeviceForm
            devices={devices}
            currentUser={currentUser}
            onSaved={() => loadData(false)}
            headerTitle={settings.headerTitle}
            technicianName={effectiveTechName}
            initialSerial={prefilledSerial}
          />
        )}

        {activeTab === 'history' && (
          <DeviceHistory
            devices={devices}
            onRefresh={() => loadData(false)}
            headerTitle={settings.headerTitle}
            technicianName={effectiveTechName}
            currentUser={currentUser}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsTab
            devices={devices}
            currentUser={currentUser}
            onRefresh={() => loadData(false)}
          />
        )}

        {activeTab === 'settings' && isAdmin && (
          <SettingsTab
            settings={settings}
            onUpdate={setSettings}
          />
        )}

        {activeTab === 'users' && isAdmin && (
          <UsersTab
            currentUser={currentUser}
          />
        )}
      </main>

      {/* Quiet Bottom Status Strip */}
      <footer className="border-t border-slate-700 px-6 py-2.5 text-xs text-slate-500 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database size={13} className={serverStatus.connected ? 'text-emerald-600' : 'text-rose-600'} />
          <span>
            {serverStatus.connected
              ? `السيرفر المركزي متصل (${serverStatus.url})`
              : 'السيرفر المركزي غير متصل'}
          </span>
        </div>
        <div>
          الطابعة: <span className="text-slate-300 font-mono">{settings.printerName || 'غير محددة'}</span>
        </div>
      </footer>

      <ServerLogsModal
        isOpen={showLogsModal}
        onClose={() => setShowLogsModal(false)}
        serverUrl={serverStatus.url}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AlertProvider>
      <LoadingProvider>
        <MainAppContent />
      </LoadingProvider>
    </AlertProvider>
  );
};
