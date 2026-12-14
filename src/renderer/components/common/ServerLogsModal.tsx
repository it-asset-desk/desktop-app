import React, { useState, useEffect } from 'react';
import { ServerLogEntry } from '../../../global';
import { Server, Terminal, RefreshCw, Trash2, Copy, Check, X, AlertCircle, AlertTriangle, Info, FileText } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  serverUrl: string;
}

export const ServerLogsModal: React.FC<Props> = ({ isOpen, onClose, serverUrl }) => {
  const [logs, setLogs] = useState<ServerLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [logPath, setLogPath] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    try {
      const [fetchedLogs, path] = await Promise.all([
        window.api.getServerLogs(),
        window.api.getLogFilePath(),
      ]);
      setLogs(fetchedLogs || []);
      setLogPath(path || '');
    } catch (err) {
      console.error('Failed to load server logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadLogs();
    }
  }, [isOpen]);

  const handleClearLogs = async () => {
    if (window.confirm('هل أنت متأكد من مسح جميع سجلات الاتصال بالسيرفر؟')) {
      await window.api.clearServerLogs();
      setLogs([]);
    }
  };

  const handleCopyLogs = () => {
    if (logs.length === 0) return;
    const text = logs
      .map(
        l =>
          `[${l.timestamp}] [${l.level}] [${l.endpoint}] Target: ${l.targetUrl}\nMessage: ${l.message}${
            l.details ? `\nDetails: ${l.details}` : ''
          }\n----------------------------------------`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in"
      dir="rtl"
    >
      <div className="relative flex flex-col w-full max-w-3xl max-h-[85vh] rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                <span>سجل تشخيص وأخطاء الاتصال بالسيرفر</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {logs.length} سجل
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                عنوان السيرفر المستهدف: <span className="text-emerald-400">{serverUrl || 'غير محدد'}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between px-6 py-2.5 bg-slate-900/80 border-b border-slate-800 text-xs">
          <div className="text-slate-400 flex items-center gap-1.5 truncate max-w-md font-mono text-[11px]">
            <FileText className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="truncate" title={logPath}>
              مسار الملف: {logPath || 'server_connection.log'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={loadLogs}
              disabled={loading}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1"
              title="تحديث السجلات"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </button>

            <button
              onClick={handleCopyLogs}
              disabled={logs.length === 0}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1 disabled:opacity-50"
              title="نسخ السجلات للحافظة"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'تم النسخ!' : 'نسخ'}</span>
            </button>

            <button
              onClick={handleClearLogs}
              disabled={logs.length === 0}
              className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors flex items-center gap-1 disabled:opacity-50"
              title="مسح السجل"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>مسح</span>
            </button>
          </div>
        </div>

        {/* Logs List Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3 font-mono text-xs">
          {logs.length === 0 ? (
            <div className="text-center py-16 text-slate-500 flex flex-col items-center">
              <Server className="w-12 h-12 text-slate-700 mb-3 animate-pulse" />
              <p className="font-sans text-sm font-semibold text-slate-400">لا توجد أخطاء اتصال مسجلة حتى الآن.</p>
              <p className="text-xs text-slate-500 mt-1">
                يتم تسجيل أي فشل في الاتصال بقاعدة بيانات السيرفر تلقائياً هنا في ملف دائم.
              </p>
            </div>
          ) : (
            logs.map(log => {
              const isError = log.level === 'ERROR';
              const isWarn = log.level === 'WARN';
              return (
                <div
                  key={log.id}
                  className={`p-3.5 rounded-xl border ${
                    isError
                      ? 'bg-rose-950/20 border-rose-900/50 text-rose-200'
                      : isWarn
                      ? 'bg-amber-950/20 border-amber-900/50 text-amber-200'
                      : 'bg-slate-800/40 border-slate-700/60 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          isError
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : isWarn
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        }`}
                      >
                        {log.level}
                      </span>
                      <span className="text-slate-400 font-semibold">{log.endpoint}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{log.timestamp}</span>
                  </div>

                  <p className="font-sans font-medium text-xs leading-relaxed text-slate-200">{log.message}</p>

                  {log.details && (
                    <div className="mt-2 p-2 rounded-lg bg-black/40 border border-slate-800 text-[11px] text-slate-400 overflow-x-auto whitespace-pre-wrap dir-ltr text-left">
                      {log.details}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-400">
          <span>البرنامج يعمل بنمط السيرفر المركزي فقط (Server-Only Database).</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
