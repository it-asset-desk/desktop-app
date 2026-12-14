import React from 'react';
import { DeviceRecord } from '../../../types';
import { LabelPreview } from '../LabelPreview';
import { Printer, RefreshCw, X, CheckCircle, AlertCircle } from 'lucide-react';

interface ReprintModalProps {
  device: DeviceRecord | null;
  copies: number;
  isPrinting: boolean;
  printStatus: { type: 'success' | 'error'; text: string } | null;
  headerTitle: string;
  technicianName: string;
  onCopiesChange: (copies: number) => void;
  onPrint: () => void;
  onClose: () => void;
}

export const ReprintModal: React.FC<ReprintModalProps> = ({
  device,
  copies,
  isPrinting,
  printStatus,
  headerTitle,
  technicianName,
  onCopiesChange,
  onPrint,
  onClose,
}) => {
  if (!device) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 left-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X size={20} />
        </button>

        <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
          <Printer size={20} className="text-cyan-400" />
          إعادة طباعة استيكر الباركود
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          كود الجهاز: <span className="font-mono text-cyan-400 font-bold">{device.tag_code || device.serial_number}</span> - {device.department}
        </p>

        {printStatus && (
          <div className={`p-3 rounded-xl mb-4 flex items-center gap-2.5 text-xs ${
            printStatus.type === 'success' 
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
              : 'bg-red-500/10 border border-red-500/30 text-red-400'
          }`}>
            {printStatus.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{printStatus.text}</span>
          </div>
        )}

        {/* Live Preview */}
        <div className="bg-slate-950/70 p-3 rounded-xl border border-slate-800 flex justify-center mb-5 overflow-hidden">
          <div className="scale-90 origin-top">
            <LabelPreview
              device={device}
              headerTitle={headerTitle}
              technicianName={technicianName}
            />
          </div>
        </div>

        {/* Copies selector */}
        <div className="flex items-center justify-between bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-3 mb-5">
          <span className="text-xs font-semibold text-slate-300">عدد النسخ المطلوب طباعتها:</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCopiesChange(Math.max(1, copies - 1))}
              className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-base flex items-center justify-center transition-colors"
            >
              -
            </button>
            <input
              type="number"
              min="1"
              max="99"
              value={copies}
              onChange={e => onCopiesChange(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-14 text-center bg-slate-900 border border-slate-700 rounded-lg py-1 text-sm font-bold text-white focus:outline-none focus:border-cyan-500 font-mono"
            />
            <button
              type="button"
              onClick={() => onCopiesChange(Math.min(99, copies + 1))}
              className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold text-base flex items-center justify-center transition-colors"
            >
              +
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isPrinting}
            onClick={onPrint}
            className="w-full h-11 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-cyan-900/40 transition-all disabled:opacity-50 text-sm"
          >
            {isPrinting ? <RefreshCw className="animate-spin" size={16} /> : <Printer size={16} />}
            <span>طباعة الملصق الآن</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl flex items-center justify-center transition-colors border border-slate-700 text-sm"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};

