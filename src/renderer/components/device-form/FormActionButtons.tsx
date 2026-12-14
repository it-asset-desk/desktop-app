import React from 'react';
import { Printer, Save, RefreshCw } from 'lucide-react';

interface FormActionButtonsProps {
  copies: number;
  loading: boolean;
  onCopiesChange: (copies: number) => void;
  onSubmit: (shouldPrint: boolean) => void;
}

export const FormActionButtons: React.FC<FormActionButtonsProps> = ({
  copies,
  loading,
  onCopiesChange,
  onSubmit,
}) => {
  return (
    <div className="pt-2 space-y-3">
      {/* Copies Selector */}
      <div className="flex items-center justify-between bg-slate-900/60 border border-slate-700/60 rounded-xl px-4 py-2.5">
        <span className="text-xs font-semibold text-slate-300">عدد الملصقات المطلوب طباعتها:</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onCopiesChange(Math.max(1, copies - 1))}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-base flex items-center justify-center transition-colors border border-slate-700"
          >
            -
          </button>
          <input
            type="number"
            min="1"
            max="99"
            value={copies}
            onChange={e => onCopiesChange(Math.max(1, parseInt(e.target.value, 10) || 1))}
            className="w-14 text-center bg-slate-800 border border-slate-700 rounded-lg py-1 text-sm font-bold text-white focus:outline-none focus:border-emerald-500 font-mono"
          />
          <button
            type="button"
            onClick={() => onCopiesChange(Math.min(99, copies + 1))}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-base flex items-center justify-center transition-colors border border-slate-700"
          >
            +
          </button>
        </div>
      </div>

      {/* Symmetrical Action Buttons (50% / 50%) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={() => onSubmit(true)}
          className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-bold px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/40 transition-all disabled:opacity-50 text-sm"
        >
          {loading ? <RefreshCw className="animate-spin" size={18} /> : <Printer size={18} />}
          <span>حفظ وطباعة الباركود (50×28 مم)</span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => onSubmit(false)}
          className="w-full h-12 bg-slate-700 hover:bg-slate-600 active:scale-[0.99] text-slate-200 font-bold px-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 border border-slate-600 text-sm"
        >
          <Save size={18} />
          <span>حفظ في السجل فقط</span>
        </button>
      </div>
    </div>
  );
};

