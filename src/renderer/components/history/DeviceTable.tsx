import React from 'react';
import { DeviceRecord, UserAccount } from '../../../types';
import { Printer, Trash2, Hash, Laptop, Network } from 'lucide-react';

interface DeviceTableProps {
  devices: DeviceRecord[];
  currentUser?: UserAccount;
  onOpenPrintModal: (device: DeviceRecord) => void;
  onDeleteDevice: (id?: number) => void;
}

export const DeviceTable: React.FC<DeviceTableProps> = ({
  devices,
  currentUser,
  onOpenPrintModal,
  onDeleteDevice,
}) => {
  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl shadow-xl overflow-hidden backdrop-blur-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-900/90 text-slate-400 text-xs border-b border-slate-700">
              <th className="py-4 px-4 font-semibold">كود الباركود الموحد</th>
              <th className="py-4 px-4 font-semibold">المكان / المستشفى</th>
              <th className="py-4 px-4 font-semibold">الدور</th>
              <th className="py-4 px-4 font-semibold">نوع الجهاز</th>
              <th className="py-4 px-4 font-semibold">السيريال نمبر</th>
              <th className="py-4 px-4 font-semibold">المواصفات (RAM / HDD)</th>
              <th className="py-4 px-4 font-semibold">الشبكة (IP & MAC)</th>
              <th className="py-4 px-4 font-semibold">تاريخ التسجيل</th>
              <th className="py-4 px-4 font-semibold text-center">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50 text-sm">
            {devices.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-500 text-sm">
                  لا توجد أجهزة مطابقة للبحث أو التصفية الحالية
                </td>
              </tr>
            ) : (
              devices.map((device) => (
                <tr key={device.id} className="hover:bg-slate-700/30 transition-colors">
                  {/* Tag Code */}
                  <td className="py-4 px-4">
                    <span className="font-mono text-cyan-400 font-extrabold bg-cyan-950/60 border border-cyan-800/50 px-2.5 py-1 rounded-lg text-xs tracking-wider">
                      {device.tag_code || '---'}
                    </span>
                  </td>

                  {/* Location */}
                  <td className="py-4 px-4">
                    <div className="font-bold text-white text-xs">{device.department || device.username || '---'}</div>
                    {device.location_code && (
                      <div className="text-[10px] text-cyan-400/80 font-mono">مبنى #{device.location_code}</div>
                    )}
                  </td>

                  {/* Floor */}
                  <td className="py-4 px-4 text-xs font-semibold text-slate-300">
                    <span className="bg-slate-900/80 border border-slate-700 px-2 py-0.5 rounded text-[11px]">
                      {device.floor ? `دور ${device.floor}` : 'دور 1'}
                    </span>
                  </td>

                  {/* Device Type */}
                  <td className="py-4 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 text-slate-300 text-xs border border-slate-700">
                      <Laptop size={12} className="text-cyan-400" />
                      {device.device_type}
                    </span>
                  </td>

                  {/* Serial */}
                  <td className="py-4 px-4">
                    <div className="font-mono text-slate-300 text-xs font-semibold">{device.serial_number}</div>
                    {device.os_version && (
                      <div className="text-[10px] text-slate-500">{device.os_version}</div>
                    )}
                  </td>

                  {/* RAM & HDD */}
                  <td className="py-4 px-4 text-xs font-mono">
                    <div className="flex flex-wrap gap-1">
                      {device.ram && (
                        <span className="bg-indigo-950/60 text-indigo-300 border border-indigo-800/40 px-1.5 py-0.5 rounded text-[10px] font-bold">
                          {device.ram}
                        </span>
                      )}
                      {device.hard_disk && (
                        <span className="bg-amber-950/60 text-amber-300 border border-amber-800/40 px-1.5 py-0.5 rounded text-[10px] font-bold">
                          {device.hard_disk}
                        </span>
                      )}
                      {!device.ram && !device.hard_disk && (
                        <span className="text-slate-500 text-[11px]">---</span>
                      )}
                    </div>
                  </td>

                  {/* IP & MAC */}
                  <td className="py-4 px-4 font-mono text-xs">
                    <div className="text-emerald-400 text-[11px] font-semibold">{device.ip_address || '---'}</div>
                    <div className="text-slate-400 text-[10px]">{device.mac_address || '---'}</div>
                  </td>

                  {/* Date Out */}
                  <td className="py-4 px-4 font-mono text-xs text-slate-300">
                    {device.date_out || '---'}
                  </td>

                  {/* Action Buttons */}
                  <td className="py-4 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => onOpenPrintModal(device)}
                        title="إعادة طباعة الاستيكر"
                        className="p-1.5 bg-slate-900 hover:bg-cyan-600/30 text-cyan-400 rounded-lg transition-colors border border-slate-700 hover:border-cyan-500/50"
                      >
                        <Printer size={15} />
                      </button>

                      {(!currentUser || currentUser.role === 'admin') && (
                        <button
                          onClick={() => onDeleteDevice(device.id)}
                          title="حذف من السجل"
                          className="p-1.5 bg-slate-900 hover:bg-rose-600/30 text-rose-400 rounded-lg transition-colors border border-slate-700 hover:border-rose-500/50"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

