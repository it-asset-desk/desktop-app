import React from 'react';
import { ScanLine, CheckCircle } from 'lucide-react';

interface DeviceIdentityRowProps {
  deviceType: string;
  serialNumber: string;
  deviceTypes: string[];
  scannedFeedback: boolean;
  serialInputRef: React.RefObject<HTMLInputElement | null>;
  onDeviceTypeChange: (type: string) => void;
  onSerialChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSerialKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

export const DeviceIdentityRow: React.FC<DeviceIdentityRowProps> = ({
  deviceType,
  serialNumber,
  deviceTypes,
  scannedFeedback,
  serialInputRef,
  onDeviceTypeChange,
  onSerialChange,
  onSerialKeyDown,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Device Type */}
      <div>
        <div className="flex items-center justify-between h-5 mb-1.5">
          <label className="text-xs font-semibold text-slate-300">نوع الجهاز</label>
          <span className="text-[10px] text-slate-500">Hardware</span>
        </div>
        <select
          className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
          value={deviceType}
          onChange={e => onDeviceTypeChange(e.target.value)}
        >
          {deviceTypes.map(t => (
            <option key={t} value={t.split(' ')[0]}>{t}</option>
          ))}
        </select>
      </div>

      {/* Serial Number with Barcode Scanner Indicator */}
      <div>
        <div className="flex items-center justify-between h-5 mb-1.5">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 whitespace-nowrap">
            <ScanLine size={14} className={scannedFeedback ? 'text-emerald-400 animate-pulse' : 'text-cyan-400'} />
            <span>السيريال نمبر (S/N)</span>
            <span className="text-red-400 font-bold">*</span>
          </label>
          {scannedFeedback ? (
            <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle size={11} />
              تم المسح!
            </span>
          ) : (
            <span className="text-[10px] text-cyan-400/80 bg-cyan-950/60 border border-cyan-800/40 px-2 py-0.5 rounded-full whitespace-nowrap">
              جاهز للسكانر ⚡
            </span>
          )}
        </div>
        <input
          ref={serialInputRef}
          type="text"
          placeholder="امسح باركود السيريال أو اكتبه..."
          className={`w-full h-11 bg-slate-900 border rounded-xl px-3.5 text-sm text-white focus:outline-none font-mono tracking-wider transition-all ${
            scannedFeedback 
              ? 'border-emerald-500 ring-2 ring-emerald-500/30' 
              : 'border-slate-700 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500'
          }`}
          value={serialNumber || ''}
          onChange={onSerialChange}
          onKeyDown={onSerialKeyDown}
        />
      </div>
    </div>
  );
};
