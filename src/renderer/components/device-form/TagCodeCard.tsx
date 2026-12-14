import React from 'react';
import { Barcode } from 'lucide-react';

interface TagCodeCardProps {
  tagCode?: string;
  locationCode?: string;
  department?: string;
  floor?: number | string;
  deviceSeq?: number | string;
}

export const TagCodeCard: React.FC<TagCodeCardProps> = ({
  tagCode,
  locationCode = '01',
  department = '',
  floor = 1,
  deviceSeq = 1,
}) => {
  return (
    <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-slate-900 border border-cyan-500/30 grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
          <Barcode size={24} />
        </div>
        <div>
          <div className="text-[11px] text-cyan-300 font-medium">كود الباركود الموحد للجهاز:</div>
          <div className="text-xl font-mono font-extrabold text-cyan-400 tracking-wider">
            {tagCode || '00-0-000'}
          </div>
        </div>
      </div>
      <div className="flex md:justify-end items-center flex-wrap text-xs font-mono text-slate-300 gap-2 border-t md:border-t-0 md:border-r border-slate-700/60 pt-2.5 md:pt-0 md:pr-4">
        <div className="bg-slate-800/90 px-2.5 py-1.5 rounded-lg border border-slate-700">
          مكان: <span className="text-cyan-400 font-bold">{locationCode}</span> ({department})
        </div>
        <div className="bg-slate-800/90 px-2.5 py-1.5 rounded-lg border border-slate-700">
          دور: <span className="text-cyan-400 font-bold">{floor}</span>
        </div>
        <div className="bg-slate-800/90 px-2.5 py-1.5 rounded-lg border border-slate-700">
          جهاز: <span className="text-emerald-400 font-bold">#{String(deviceSeq || 1).padStart(3, '0')}</span>
        </div>
      </div>
    </div>
  );
};

