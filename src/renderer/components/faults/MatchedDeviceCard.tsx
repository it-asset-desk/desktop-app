import React from 'react';
import { DeviceRecord } from '../../../types';
import { Barcode, MapPin, Layers, Laptop, HardDrive, Cpu, Printer, PlusCircle, AlertCircle } from 'lucide-react';

interface MatchedDeviceCardProps {
  matchedDevice: DeviceRecord | null;
  notFoundQuery: string | null;
  onNavigateToNewDevice: (scannedSerial?: string) => void;
  onPrintDeviceLabel: (device: DeviceRecord) => void;
}

export const MatchedDeviceCard: React.FC<MatchedDeviceCardProps> = ({
  matchedDevice,
  notFoundQuery,
  onNavigateToNewDevice,
  onPrintDeviceLabel,
}) => {
  if (notFoundQuery && !matchedDevice) {
    return (
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 animate-fadeIn">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
            <AlertCircle size={20} />
          </div>
          <div>
            <div className="text-sm font-bold text-white">
              الجهاز غير مسجل بالنظام: <span className="font-mono text-amber-300 font-extrabold">{notFoundQuery}</span>
            </div>
            <div className="text-xs text-slate-400">
              يمكنك تكويد هذا الجهاز فوراً وطباعة استيكر الباركود وتعيين مكانه في ثوانٍ.
            </div>
          </div>
        </div>
        <button
          onClick={() => onNavigateToNewDevice(notFoundQuery)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-900/30 transition-all shrink-0"
        >
          <PlusCircle size={15} />
          <span>تكويد وطباعة استيكر للجهاز</span>
        </button>
      </div>
    );
  }

  if (!matchedDevice) return null;

  return (
    <div className="bg-gradient-to-r from-slate-800 via-slate-800 to-slate-900 border border-cyan-500/40 rounded-2xl p-5 shadow-xl relative overflow-hidden animate-fadeIn">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Device Primary Info */}
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center shrink-0">
            <Barcode size={30} />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-lg font-mono font-extrabold text-cyan-400 tracking-wider">
                {matchedDevice.tag_code || 'بدون كود'}
              </span>
              <span className="bg-slate-700/80 text-slate-200 text-xs px-2.5 py-0.5 rounded-lg border border-slate-600 flex items-center gap-1">
                <Laptop size={12} className="text-cyan-400" />
                {matchedDevice.device_type}
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-300 flex-wrap">
              <span className="flex items-center gap-1 font-semibold text-white">
                <MapPin size={13} className="text-cyan-400" />
                {matchedDevice.department || 'المكان غير محدد'}
              </span>
              <span className="bg-slate-700/60 px-2 py-0.5 rounded text-[11px] font-bold text-cyan-300">
                {matchedDevice.floor ? `الدور ${matchedDevice.floor}` : 'الدور 1'}
              </span>
              <span className="text-slate-400 font-mono">
                S/N: <span className="text-slate-200 font-semibold">{matchedDevice.serial_number}</span>
              </span>
            </div>

            {/* Hardware Specs badges */}
            <div className="flex items-center gap-2 text-xs font-mono pt-1 flex-wrap">
              {matchedDevice.ram && (
                <span className="bg-indigo-950/60 text-indigo-300 border border-indigo-800/40 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1">
                  <Cpu size={11} />
                  RAM: {matchedDevice.ram}
                </span>
              )}
              {matchedDevice.hard_disk && (
                <span className="bg-amber-950/60 text-amber-300 border border-amber-800/40 px-2 py-0.5 rounded text-[11px] font-bold flex items-center gap-1">
                  <HardDrive size={11} />
                  HDD: {matchedDevice.hard_disk}
                </span>
              )}
              {matchedDevice.ip_address && (
                <span className="bg-slate-900 border border-slate-700 text-emerald-400 px-2 py-0.5 rounded text-[11px]">
                  IP: {matchedDevice.ip_address}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Print Sticker Shortcut */}
        <div className="flex items-center gap-2 self-end lg:self-center">
          <button
            type="button"
            onClick={() => onPrintDeviceLabel(matchedDevice)}
            className="bg-slate-700 hover:bg-cyan-600 text-slate-200 hover:text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-slate-600 shadow-md"
          >
            <Printer size={15} />
            <span>طباعة استيكر 50×28 مم</span>
          </button>
        </div>
      </div>
    </div>
  );
};

