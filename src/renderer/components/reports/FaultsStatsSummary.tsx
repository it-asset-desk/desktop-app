import React from 'react';
import { Wrench, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';

interface FaultsStatsSummaryProps {
  stats: {
    total: number;
    inProgress: number;
    pending: number;
    completed: number;
  };
}

export const FaultsStatsSummary: React.FC<FaultsStatsSummaryProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">إجمالي كروت الأعطال</div>
        <div className="text-xl font-extrabold text-amber-400 font-mono mt-1">{stats.total}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">قيد الفحص والإصلاح</div>
        <div className="text-xl font-extrabold text-yellow-400 font-mono mt-1">{stats.inProgress}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">في الانتظار</div>
        <div className="text-xl font-extrabold text-rose-400 font-mono mt-1">{stats.pending}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">تم الإصلاح وجاهز</div>
        <div className="text-xl font-extrabold text-emerald-400 font-mono mt-1">{stats.completed}</div>
      </div>
    </div>
  );
};

