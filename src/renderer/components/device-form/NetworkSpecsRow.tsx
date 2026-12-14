import React from 'react';

interface NetworkSpecsRowProps {
  osVersion: string;
  dateOut: string;
  ipAddress: string;
  macAddress: string;
  notes?: string;
  onOsVersionChange: (val: string) => void;
  onDateOutChange: (val: string) => void;
  onIpAddressChange: (val: string) => void;
  onMacAddressChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onNotesChange?: (val: string) => void;
}

export const NetworkSpecsRow: React.FC<NetworkSpecsRowProps> = ({
  osVersion,
  dateOut,
  ipAddress,
  macAddress,
  onOsVersionChange,
  onDateOutChange,
  onIpAddressChange,
  onMacAddressChange,
}) => {
  return (
    <>
      {/* Row: OS / Model & Registration Date */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between h-5 mb-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
              <span>نظام التشغيل / الموديل</span>
              <span className="text-red-400 font-bold">*</span>
            </label>
            <span className="text-[10px] text-slate-500">OS / Model</span>
          </div>
          <input
            type="text"
            placeholder="مثال: Win 11 Pro أو HP LaserJet M404"
            className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-emerald-500"
            value={osVersion || ''}
            onChange={e => onOsVersionChange(e.target.value)}
          />
        </div>

        <div>
          <div className="flex items-center justify-between h-5 mb-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
              <span>تاريخ التسجيل</span>
              <span className="text-red-400 font-bold">*</span>
            </label>
            <span className="text-[10px] text-slate-500">Reg Date</span>
          </div>
          <input
            type="date"
            className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-emerald-500"
            value={dateOut || ''}
            onChange={e => onDateOutChange(e.target.value)}
          />
        </div>
      </div>

      {/* Row: IP & MAC */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between h-5 mb-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
              <span>عنوان الشبكة (IP Address)</span>
              <span className="text-red-400 font-bold">*</span>
            </label>
            <span className="text-[10px] text-slate-500 font-mono">IPv4</span>
          </div>
          <input
            type="text"
            placeholder="192.168.1.50"
            className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono"
            value={ipAddress || ''}
            onChange={e => onIpAddressChange(e.target.value)}
          />
        </div>

        <div>
          <div className="flex items-center justify-between h-5 mb-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
              <span>الماك أدرس (MAC Address)</span>
              <span className="text-red-400 font-bold">*</span>
            </label>
            <span className="text-[10px] text-slate-500 font-mono">Physical</span>
          </div>
          <input
            type="text"
            placeholder="A4:BB:6D:12:9F:3C"
            className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3.5 text-sm text-white focus:outline-none focus:border-emerald-500 font-mono tracking-wider"
            value={macAddress || ''}
            onChange={onMacAddressChange}
          />
        </div>
      </div>
    </>
  );
};
