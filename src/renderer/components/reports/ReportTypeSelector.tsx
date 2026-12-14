import React from 'react';
import { Building2, Wrench } from 'lucide-react';

interface ReportTypeSelectorProps {
  reportType: 'inventory' | 'faults';
  totalDevices: number;
  totalFaults: number;
  onSelectType: (type: 'inventory' | 'faults') => void;
}

export const ReportTypeSelector: React.FC<ReportTypeSelectorProps> = ({
  reportType,
  totalDevices,
  totalFaults,
  onSelectType,
}) => {
  return (
    <div className="flex items-center gap-3 bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700/80 w-fit backdrop-blur-sm">
      <button
        onClick={() => onSelectType('inventory')}
        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
          reportType === 'inventory'
            ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-900/30'
            : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
        }`}
      >
        <Building2 size={16} />
        <span>تقرير عهد الأجهزة بالمواقع</span>
        <span className="bg-slate-900/60 px-2 py-0.5 rounded-full text-[10px] font-mono">
          {totalDevices}
        </span>
      </button>

      <button
        onClick={() => onSelectType('faults')}
        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
          reportType === 'faults'
            ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg shadow-amber-900/30'
            : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
        }`}
      >
        <Wrench size={16} />
        <span>تقرير سجل الأعطال والصيانة</span>
        <span className="bg-slate-900/60 px-2 py-0.5 rounded-full text-[10px] font-mono">
          {totalFaults}
        </span>
      </button>
    </div>
  );
};

