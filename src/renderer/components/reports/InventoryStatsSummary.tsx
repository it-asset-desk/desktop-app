import React from 'react';
import { Building2, Laptop, Printer, Network, HardDrive, ShieldCheck } from 'lucide-react';

interface InventoryStatsSummaryProps {
  stats: {
    total: number;
    occupiedBuildings: number;
    pcs: number;
    laptops: number;
    printers: number;
    network: number;
  };
}

export const InventoryStatsSummary: React.FC<InventoryStatsSummaryProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">إجمالي الأجهزة</div>
        <div className="text-xl font-extrabold text-cyan-400 font-mono mt-1">{stats.total}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">المباني المشغولة</div>
        <div className="text-xl font-extrabold text-emerald-400 font-mono mt-1">{stats.occupiedBuildings}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">كمبيوتر مكتبي</div>
        <div className="text-xl font-extrabold text-indigo-400 font-mono mt-1">{stats.pcs}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">لابتوب</div>
        <div className="text-xl font-extrabold text-purple-400 font-mono mt-1">{stats.laptops}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">طابعات</div>
        <div className="text-xl font-extrabold text-amber-400 font-mono mt-1">{stats.printers}</div>
      </div>
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 backdrop-blur-sm">
        <div className="text-[11px] text-slate-400 font-medium">سيرفرات وشبكات</div>
        <div className="text-xl font-extrabold text-rose-400 font-mono mt-1">{stats.network}</div>
      </div>
    </div>
  );
};

