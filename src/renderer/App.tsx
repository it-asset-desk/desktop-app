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
import { 
  PlusCircle, 
  History, 
  Settings, 
  Tag, 
  ShieldCheck, 
  Shield, 
  User, 
  LogOut, 
  Users, 
  Wrench, 
  BarChart3, 
  Server, 
  AlertTriangle, 
  RefreshCw, 
  Terminal,
  Database
} from 'lucide-react';
import { renderLabelToCanvas, canvasToZPL } from './utils/labelCanvasRenderer';
import appLogo from './assets/logo.png';

const MainAppContent: React.FC = () => {
  const { showError, showSuccess, showWarning, showInfo } = useAlert();
  const { showLoading, hideLoading } = useLoading();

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
    url: '' 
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
        // Fetch devices only if server is connected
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

  // Initial mount
  useEffect(() => {
    loadData(true);
  }, []);

  // Periodic heartbeat every 25 seconds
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

  // If initial load in progress, display modern startup splash
  if (initialLoading) {
    return <StartupSplashScreen statusText="جاري الاتصال بقاعدة بيانات السيرفر المركزي..." />;
  }

  // If user is not logged in, display the Login screen
  if (!currentUser) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} />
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

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans" dir="rtl">
      {/* Top Navbar */}
      <header className="bg-slate-900/95 border-b border-slate-800 px-3 sm:px-6 py-2.5 sticky top-0 z-50 backdrop-blur-md shadow-lg">
        <div className="w-full flex flex-col gap-2.5">
          
          {/* Row 1: Brand & Logo (Right) + Server Status + User Controls (Left) */}
          <div className="flex items-center justify-between w-full gap-3">
            {/* Brand Logo & Title */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shadow-md shadow-emerald-900/30 shrink-0 border border-emerald-500/30 overflow-hidden">
                <img src={appLogo} alt="شعار النظام" className="w-full h-full object-contain" />
              </div>
              <div className="flex items-center gap-2 truncate">
                <h1 className="font-extrabold text-sm sm:text-base tracking-tight text-white truncate">
                  إدارة وملصقات صيانة الأجهزة
                </h1>
                <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hidden md:inline-block shrink-0">
                  Zebra 50×28mm
                </span>

                {/* Server Status Pill (Clickable -> Opens Server Logs Modal) */}
                <button
                  onClick={() => setShowLogsModal(true)}
                  title={
                    serverStatus.connected 
                      ? `متصل بالسيرفر المركزي: ${serverStatus.url}\n(اضغط لعرض سجل التشخيص)` 
                      : `فشل الاتصال بالسيرفر المركزي: ${serverStatus.url}\n(اضغط لعرض تفاصيل الخطأ في السجل)`
                  }
                  className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-sm ${
                    serverStatus.connected
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/40 hover:bg-rose-500/25 animate-pulse'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${serverStatus.connected ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]' : 'bg-rose-500 shadow-[0_0_8px_#f43f5e]'}`} />
                  <span>{serverStatus.connected ? 'سيرفر متصل 🟢' : 'السيرفر غير متصل 🔴'}</span>
                  <Terminal size={11} className="opacity-70" />
                </button>
              </div>
            </div>

            {/* User Profile & Logout */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700/80 rounded-xl px-2.5 py-1">
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                  isAdmin ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                }`}>
                  {isAdmin ? <Shield size={12} /> : <User size={12} />}
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold text-white flex items-center gap-1">
                    <span>{currentUser.name}</span>
                    <span className={`text-[9px] px-1 rounded border font-semibold ${
                      isAdmin ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    }`}>
                      {isAdmin ? 'مدير' : 'فني'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                title="تسجيل الخروج"
                className="p-1.5 sm:px-2.5 sm:py-1 bg-slate-800 hover:bg-red-500/20 hover:text-red-400 text-slate-400 border border-slate-700 rounded-xl transition-colors flex items-center gap-1 text-xs font-semibold cursor-pointer"
              >
                <LogOut size={13} />
                <span className="hidden sm:inline">خروج</span>
              </button>
            </div>
          </div>

          {/* Row 2: Navigation Tabs */}
          <div className="w-full flex items-center justify-start sm:justify-center overflow-x-auto no-scrollbar py-0.5">
            <nav className="inline-flex items-center gap-1.5 bg-slate-800/95 p-1 rounded-xl border border-slate-700/80 shadow-inner shrink-0">
              <button
                onClick={() => setActiveTab('faults')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'faults'
                    ? 'bg-amber-600 text-white shadow-md shadow-amber-900/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Wrench size={14} />
                <span>تسجيل عطل</span>
              </button>

              <button
                onClick={() => {
                  setPrefilledSerial('');
                  setActiveTab('new');
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'new'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <PlusCircle size={14} />
                <span>جهاز جديد</span>
              </button>

              <button
                onClick={() => setActiveTab('history')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-cyan-600 text-white shadow-md shadow-cyan-900/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <History size={14} />
                <span>سجل الأجهزة ({devices.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('reports')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'reports'
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-900/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <BarChart3 size={14} />
                <span>تقارير العهدة</span>
              </button>

              {isAdmin && (
                <>
                  <button
                    onClick={() => setActiveTab('settings')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      activeTab === 'settings'
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                        : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <Settings size={14} />
                    <span>الإعدادات</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('users')}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      activeTab === 'users'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30'
                        : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <Users size={14} />
                    <span>المستخدمين</span>
                  </button>
                </>
              )}
            </nav>
          </div>

        </div>
      </header>

      {/* Prominent Sticky Warning Banner when Server is Disconnected */}
      {!serverStatus.connected && (
        <div className="bg-gradient-to-r from-rose-950/90 via-slate-900/95 to-rose-950/90 border-b border-rose-800/80 px-4 py-3 shadow-lg shadow-rose-950/30">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-right">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle size={18} className="animate-pulse" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
                  <span>تنبيه: لا يوجد اتصال بخادم قاعدة البيانات المركزي</span>
                  <span className="font-mono text-[11px] text-rose-300" dir="ltr">
                    ({serverStatus.url || 'http://128.16.7.75:5000'})
                  </span>
                </h4>
                <p className="text-[11px] text-rose-200/80 mt-0.5">
                  تم حظر حفظ البيانات محلياً لحماية التناسق. لن تتمكن من إضافة أجهزة أو تذاكر حتى استعادة الاتصال بالسيرفر.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleManualReconnect}
                disabled={checkingConnection}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                <RefreshCw size={13} className={checkingConnection ? 'animate-spin' : ''} />
                <span>إعادة المحاولة ⚡</span>
              </button>

              <button
                onClick={() => setShowLogsModal(true)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Terminal size={13} className="text-rose-400" />
                <span>سجل الأخطاء (Logging)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Body */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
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

      {/* Footer */}
      <footer className="border-t border-slate-800/80 px-6 py-3 text-center text-[11px] text-slate-500 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database size={14} className={serverStatus.connected ? 'text-emerald-500' : 'text-rose-500'} />
          <span>
            {serverStatus.connected
              ? `متصل بقاعدة البيانات المركزية (${serverStatus.url}) - لا توجد بيانات محلية`
              : 'خادم قاعدة البيانات المركزي غير متصل - تم إيقاف الحفظ المحلي'}
          </span>
        </div>
        <div>
          طابعة مجهزة: <span className="text-slate-300 font-mono">{settings.printerName || 'لم تحدد طابعة بعد'}</span>
        </div>
      </footer>

      {/* Diagnostic Logs Modal */}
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
