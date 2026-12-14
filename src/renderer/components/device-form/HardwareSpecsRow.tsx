import React from 'react';
import { Cpu, HardDrive } from 'lucide-react';

interface HardwareSpecsRowProps {
  ram: string;
  hardDisk: string;
  onRamChange: (val: string) => void;
  onHardDiskChange: (val: string) => void;
}

const RAM_PRESETS = ['1 GB', '2 GB', '4 GB', '8 GB', '16 GB', '32 GB'];
const HDD_PRESETS = ['160 HDD', '250 HDD', '320 HDD', '500 HDD', '1 TB HDD', '2 TB HDD'];

export const HardwareSpecsRow: React.FC<HardwareSpecsRowProps> = ({
  ram,
  hardDisk,
  onRamChange,
  onHardDiskChange,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* RAM (حجم / عدد الرامات) - تبدأ من 1 جيجا */}
      <div>
        <div className="flex items-center justify-between h-5 mb-1.5">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Cpu size={14} className="text-indigo-400" />
            <span>الرامات (RAM)</span>
          </label>
          <span className="text-[10px] text-slate-500 font-mono">Memory</span>
        </div>
        <input
          type="text"
          placeholder="مثال: 1 GB أو 4 GB أو 8 GB"
          className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors font-mono"
          value={ram || ''}
          onChange={e => onRamChange(e.target.value)}
        />
        {/* Scalable symmetrical buttons grid (6 equal buttons) */}
        <div className="grid grid-cols-6 gap-1.5 mt-2">
          {RAM_PRESETS.map(chip => (
            <button
              key={chip}
              type="button"
              onClick={() => onRamChange(chip)}
              className={`text-[10px] py-1 text-center font-bold rounded-lg border transition-all ${
                ram === chip 
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm' 
                  : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border-slate-800'
              }`}
            >
              {chip.replace(' GB', 'G')}
            </button>
          ))}
        </div>
      </div>

      {/* Hard Disk / Storage (الهارد ديسك والتخزين - هاردات HDD فقط) */}
      <div>
        <div className="flex items-center justify-between h-5 mb-1.5">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <HardDrive size={14} className="text-amber-400" />
            <span>الهارد ديسك (HDD)</span>
          </label>
          <span className="text-[10px] text-slate-500 font-mono">Storage</span>
        </div>
        <input
          type="text"
          placeholder="مثال: 500 GB HDD أو 1 TB HDD"
          className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors font-mono"
          value={hardDisk || ''}
          onChange={e => onHardDiskChange(e.target.value)}
        />
        {/* Scalable symmetrical buttons grid (6 equal buttons) */}
        <div className="grid grid-cols-6 gap-1.5 mt-2">
          {HDD_PRESETS.map(chip => (
            <button
              key={chip}
              type="button"
              onClick={() => onHardDiskChange(chip)}
              className={`text-[10px] py-1 text-center font-bold rounded-lg border transition-all ${
                hardDisk === chip 
                  ? 'bg-amber-600 text-white border-amber-500 shadow-sm' 
                  : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 border-slate-800'
              }`}
            >
              {chip.replace(' HDD', '')}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

