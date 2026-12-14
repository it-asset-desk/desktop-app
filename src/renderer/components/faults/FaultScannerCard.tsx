import React from 'react';
import { ScanLine, Search, X, CheckCircle, Sparkles } from 'lucide-react';

interface FaultScannerCardProps {
  scanQuery: string;
  scannedFeedback: boolean;
  scanInputRef: React.RefObject<HTMLInputElement | null>;
  onQueryChange: (val: string) => void;
  onSearch: (val: string) => void;
  onClear: () => void;
}

export const FaultScannerCard: React.FC<FaultScannerCardProps> = ({
  scanQuery,
  scannedFeedback,
  scanInputRef,
  onQueryChange,
  onSearch,
  onClear,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSearch(scanQuery);
    }
  };

  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="w-2.5 h-6 bg-amber-500 rounded-full inline-block"></span>
            استقبال جهاز عطلان / مسح الباركود
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            امسح استيكر الباركود الموحد للجهاز أو السيريال نمبر للتعرف الفوري على مكانه وتسجيل العطل
          </p>
        </div>

        <div className="flex items-center gap-2">
          {scannedFeedback ? (
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5">
              <CheckCircle size={14} />
              تم التعرف على الجهاز!
            </span>
          ) : (
            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1.5">
              <Sparkles size={14} />
              جاهز لمسح الباركود ⚡
            </span>
          )}
        </div>
      </div>

      <div className="relative">
        <ScanLine className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors ${
          scannedFeedback ? 'text-emerald-400 animate-pulse' : 'text-amber-400'
        }`} size={22} />
        <input
          ref={scanInputRef}
          type="text"
          placeholder="امسح باركود الجهاز الآن بالسكانر (مثال: 01-1-001) أو اكتب السيريال واضغط Enter..."
          className={`w-full bg-slate-900 border rounded-2xl pr-12 pl-24 py-3.5 text-base text-white focus:outline-none font-mono tracking-wider transition-all ${
            scannedFeedback
              ? 'border-emerald-500 ring-2 ring-emerald-500/30'
              : 'border-slate-700 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
          }`}
          value={scanQuery}
          onChange={e => onQueryChange(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="absolute left-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {scanQuery && (
            <button
              type="button"
              onClick={onClear}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSearch(scanQuery)}
            className="bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 shadow-md shadow-amber-900/30"
          >
            <Search size={14} />
            <span>بحث</span>
          </button>
        </div>
      </div>
    </div>
  );
};
