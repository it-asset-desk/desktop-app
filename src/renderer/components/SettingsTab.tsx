import React, { useState, useEffect } from 'react';
import { AppSettings } from '../../types';
import { useAlert } from './common/AlertContext';
import { ServerLogsModal } from './common/ServerLogsModal';
import { 
  Printer, 
  Settings as SettingsIcon, 
  Save, 
  RefreshCw, 
  CheckCircle, 
  Sliders, 
  Server, 
  Wifi, 
  AlertTriangle,
  Terminal,
  Database
} from 'lucide-react';
import { renderLabelToCanvas, canvasToZPL } from '../utils/labelCanvasRenderer';

interface Props {
  settings: AppSettings;
  onUpdate: (updated: AppSettings) => void;
}

export const SettingsTab: React.FC<Props> = ({ settings, onUpdate }) => {
  const { showSuccess, showError, showWarning } = useAlert();
  const [currentSettings, setCurrentSettings] = useState<AppSettings>(settings);
  const [printers, setPrinters] = useState<Array<{ name: string; isDefault: boolean }>>([]);
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [testPrinting, setTestPrinting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Server LAN connection states
  const [testingServer, setTestingServer] = useState(false);
  const [serverStatus, setServerStatus] = useState<{ success: boolean; message: string; stats?: any } | null>(null);
  const [showLogsModal, setShowLogsModal] = useState(false);

  useEffect(() => {
    setCurrentSettings(settings);
    loadPrinters();
  }, [settings]);

  const loadPrinters = async () => {
    setLoadingPrinters(true);
    try {
      const list = await window.api.getPrinters();
      setPrinters(list);
      // Auto select Zebra if found and none selected
      if (!currentSettings.printerName) {
        const zebra = list.find(p => p.name.toLowerCase().includes('zebra') || p.name.toLowerCase().includes('2824'));
        if (zebra) {
          setCurrentSettings(prev => ({ ...prev, printerName: zebra.name }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPrinters(false);
    }
  };

  const handleSave = async () => {
    await window.api.saveSettings(currentSettings);
    onUpdate(currentSettings);
    setSaveStatus('تم حفظ الإعدادات بنجاح!');
    showSuccess('تم الحفظ', 'تم حفظ إعدادات الطابعة والسيرفر بنجاح');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const handleTestServer = async () => {
    setTestingServer(true);
    setServerStatus(null);
    try {
      const url = currentSettings.serverUrl || '';
      const res = await window.api.testServerConnection(url);
      setServerStatus(res);
      if (res.success) {
        await window.api.saveSettings(currentSettings);
        onUpdate(currentSettings);
        showSuccess('نجاح الاتصال بالسيرفر', res.message);
      } else {
        showError('فشل الاتصال بالسيرفر', res.message, {
          label: 'عرض سجل الأخطاء',
          onClick: () => setShowLogsModal(true),
        });
      }
    } catch (err: any) {
      const msg = `خطأ: ${err.message}`;
      setServerStatus({ success: false, message: msg });
      showError('خطأ فحص السيرفر', msg);
    } finally {
      setTestingServer(false);
    }
  };

  const handleTestPrint = async () => {
    setTestPrinting(true);
    setTestStatus(null);
    try {
      await window.api.saveSettings(currentSettings);
      onUpdate(currentSettings);

      const testDevice = {
        device_type: 'كمبيوتر مكتبي',
        serial_number: '36J161900156',
        username: 'أحمد علي',
        os_version: 'ويندوز 11 برو',
        ip_address: '192.168.1.100',
        mac_address: '00:1A:2B:3C:4D:5E',
        date_out: new Date().toISOString().slice(0, 10),
      };

      const tempCanvas = document.createElement('canvas');
      renderLabelToCanvas(tempCanvas, testDevice, currentSettings.headerTitle, currentSettings.technicianName);
      const zpl = canvasToZPL(tempCanvas, 1, currentSettings.darkness);

      const res = await window.api.printZplDirect(zpl);
      if (!res.success) {
        setTestStatus({ type: 'error', text: `فشلت الطباعة الاختبارية: ${res.message}` });
        showError('فشل اختبار الطباعة', res.message);
      } else {
        setTestStatus({ type: 'success', text: 'تم إرسال الملصق التجريبي لطابعة Zebra بنجاح! 🖨️' });
        showSuccess('نجاح الطباعة', 'تم إرسال الملصق التجريبي لطابعة Zebra');
      }
    } catch (err: any) {
      setTestStatus({ type: 'error', text: `خطأ: ${err.message}` });
      showError('خطأ في الطباعة', err.message);
    } finally {
      setTestPrinting(false);
    }
  };

  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl backdrop-blur-sm max-w-2xl mx-auto" dir="rtl">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2.5 h-6 bg-purple-500 rounded-full inline-block"></span>
        إعدادات طابعة Zebra والسيرفر المركزي
      </h2>

      {saveStatus && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl mb-6 text-sm flex items-center gap-2">
          <CheckCircle size={16} />
          <span>{saveStatus}</span>
        </div>
      )}

      {testStatus && (
        <div className={`p-4 rounded-xl mb-6 text-sm flex items-center gap-2.5 ${
          testStatus.type === 'success' 
            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300' 
            : 'bg-red-500/15 border border-red-500/30 text-red-300'
        }`}>
          <CheckCircle size={18} className={testStatus.type === 'success' ? 'text-emerald-400' : 'text-red-400'} />
          <span className="font-medium">{testStatus.text}</span>
        </div>
      )}

      <div className="space-y-5">
        {/* Central LAN Server Configuration */}
        <div className="bg-slate-900/90 border border-sky-500/40 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-sky-300 flex items-center gap-2">
              <Server size={16} className="text-sky-400" />
              <span>خادم قاعدة البيانات المركزي (Central Server Database)</span>
            </label>
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1.5 bg-sky-950 text-sky-300 border border-sky-500/30">
              <Database size={12} className="text-sky-400" />
              <span>نمط السيرفر المركزي حصراً</span>
            </span>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            هذا البرنامج مضبوط للعمل حصرياً على قاعدة بيانات السيرفر المركزي (لا يتم تخزين أي أجهزة أو تذاكر محلياً لضمان توحيد ومزامنة العمل بين جميع الفنيين).
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              dir="ltr"
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-sky-200 font-mono placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
              value={currentSettings.serverUrl || ''}
              onChange={e => setCurrentSettings({ ...currentSettings, serverUrl: e.target.value })}
              placeholder="http://128.16.7.75:5000"
            />
            <button
              type="button"
              onClick={handleTestServer}
              disabled={testingServer}
              className="bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50 whitespace-nowrap shadow-md shadow-sky-900/30"
            >
              <RefreshCw size={13} className={testingServer ? 'animate-spin' : ''} />
              <span>فحص الاتصال ⚡</span>
            </button>
          </div>

          {serverStatus && (
            <div className={`mt-3 p-3 rounded-xl text-xs flex items-center gap-2.5 ${
              serverStatus.success
                ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
            }`}>
              {serverStatus.success ? <CheckCircle size={16} className="text-emerald-400 shrink-0" /> : <AlertTriangle size={16} className="text-rose-400 shrink-0" />}
              <div className="flex-1">
                <p className="font-semibold">{serverStatus.message}</p>
                {serverStatus.stats && (
                  <p className="text-[11px] opacity-80 mt-0.5">
                    الأجهزة المسجلة بالسيرفر: {serverStatus.stats.devicesCount} | تذاكر الصيانة: {serverStatus.stats.faultsCount} | المستخدمين: {serverStatus.stats.usersCount}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Diagnostic Log Button */}
          <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              تسجيل أخطاء وتفاصيل انقطاع الاتصال بالسيرفر (Logging):
            </span>
            <button
              type="button"
              onClick={() => setShowLogsModal(true)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Terminal size={13} className="text-rose-400" />
              <span>عرض سجل التشخيص (Logs)</span>
            </button>
          </div>
        </div>

        {/* Printer Selection */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-300">طابعة ويندوز (Zebra LP 2824 Plus)</label>
            <button
              onClick={loadPrinters}
              className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
            >
              <RefreshCw size={12} className={loadingPrinters ? 'animate-spin' : ''} />
              <span>تحديث الطابعات</span>
            </button>
          </div>
          <select
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
            value={currentSettings.printerName}
            onChange={async (e) => {
              const newName = e.target.value;
              const updated = { ...currentSettings, printerName: newName };
              setCurrentSettings(updated);
              await window.api.saveSettings(updated);
              onUpdate(updated);
            }}
          >
            <option value="">-- اختر طابعة الزيبرا --</option>
            {printers.map(p => (
              <option key={p.name} value={p.name}>
                {p.name} {p.isDefault ? '(الافتراضية)' : ''}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500 mt-1.5">
            تأكد من توصيل الطابعة عبر كابل USB واختيار اسمها الصحيح في ويندوز.
          </p>
        </div>

        {/* Darkness Slider */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-xl p-4">
          <div className="flex justify-between items-center mb-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Sliders size={14} className="text-purple-400" />
              <span>درجة غمق الطباعة الحرارية (Darkness)</span>
            </label>
            <span className="font-mono text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded font-bold">
              {currentSettings.darkness}
            </span>
          </div>
          <input
            type="range"
            min="10"
            max="30"
            step="1"
            className="w-full accent-purple-500 cursor-pointer"
            value={currentSettings.darkness}
            onChange={e => setCurrentSettings({ ...currentSettings, darkness: parseInt(e.target.value, 10) })}
          />
          <div className="flex justify-between text-[10px] text-slate-500 mt-1">
            <span>فاتح (10)</span>
            <span>قياسي (22)</span>
            <span>شديد الغمق (30)</span>
          </div>
        </div>

        {/* Custom Header Text */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            عنوان رأس الملصق (Header Title - English)
          </label>
          <input
            type="text"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500 uppercase tracking-wider font-semibold"
            value={currentSettings.headerTitle}
            onChange={e => setCurrentSettings({ ...currentSettings, headerTitle: e.target.value })}
            placeholder="DEVICE SERVICE TAG"
          />
        </div>

        {/* Technician Name */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            اسم الفني المسؤول (Technician Name)
          </label>
          <input
            type="text"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-purple-500"
            value={currentSettings.technicianName}
            onChange={e => setCurrentSettings({ ...currentSettings, technicianName: e.target.value })}
            placeholder="مثال: Waleed"
          />
        </div>

        {/* Actions */}
        <div className="pt-4 flex items-center gap-3 border-t border-slate-700/60">
          <button
            onClick={handleSave}
            className="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 px-5 rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-purple-900/40"
          >
            <Save size={18} />
            <span>حفظ الإعدادات</span>
          </button>

          <button
            onClick={handleTestPrint}
            disabled={testPrinting || !currentSettings.printerName}
            className="bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium py-3 px-5 rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {testPrinting ? <RefreshCw className="animate-spin" size={18} /> : <Printer size={18} />}
            <span>طباعة ملصق تجريبي 🏷️</span>
          </button>
        </div>
      </div>

      <ServerLogsModal
        isOpen={showLogsModal}
        onClose={() => setShowLogsModal(false)}
        serverUrl={currentSettings.serverUrl || ''}
      />
    </div>
  );
};
