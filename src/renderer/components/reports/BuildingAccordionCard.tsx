import React from 'react';
import { DeviceRecord } from '../../../types';
import { LocationInfo } from '../../utils/locationsData';
import { Building2, Layers, ChevronDown, ChevronRight, Laptop } from 'lucide-react';

interface BuildingGroup {
  building: LocationInfo;
  totalDevices: number;
  floors: Record<number, Array<DeviceRecord & { _locCode: string; _locName: string; _floor: number; _seq: number }>>;
}

interface BuildingAccordionCardProps {
  group: BuildingGroup;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const BuildingAccordionCard: React.FC<BuildingAccordionCardProps> = ({
  group,
  isCollapsed,
  onToggleCollapse,
}) => {
  const { building, totalDevices, floors } = group;

  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl shadow-xl overflow-hidden backdrop-blur-sm">
      {/* Building Header Accordion Button */}
      <button
        onClick={onToggleCollapse}
        className="w-full p-4 flex items-center justify-between bg-slate-900/70 hover:bg-slate-900/90 transition-colors text-right"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center font-mono font-bold shrink-0">
            {building.code}
          </div>
          <div>
            <div className="text-base font-bold text-white flex items-center gap-2">
              <span>{building.name}</span>
              <span className="text-xs text-slate-400 font-normal">
                ({building.floorsCount} {building.floorsCount === 1 ? 'دور' : 'أدوار'})
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              إجمالي الأجهزة بالموقع: <span className="font-mono text-cyan-400 font-bold">{totalDevices} جهاز</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">
            {isCollapsed ? 'عرض التفاصيل' : 'طي'}
          </span>
          {isCollapsed ? <ChevronDown size={18} className="text-slate-400" /> : <ChevronRight size={18} className="text-cyan-400" />}
        </div>
      </button>

      {/* Building Floor Details */}
      {!isCollapsed && (
        <div className="p-5 space-y-6 divide-y divide-slate-700/50">
          {Object.entries(floors).map(([floorStr, devicesList]) => {
            const flNum = Number(floorStr);
            if (devicesList.length === 0) return null;

            return (
              <div key={flNum} className="pt-5 first:pt-0">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="bg-cyan-950/70 text-cyan-300 border border-cyan-800/50 px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 font-mono">
                      <Layers size={13} />
                      الدور {flNum}
                    </span>
                    <span className="text-xs text-slate-400">
                      ({devicesList.length} {devicesList.length === 1 ? 'جهاز' : 'أجهزة'})
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-700/60">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-700">
                        <th className="py-2.5 px-3 font-semibold">الكود الموحد</th>
                        <th className="py-2.5 px-3 font-semibold">نوع الجهاز</th>
                        <th className="py-2.5 px-3 font-semibold">السيريال نمبر</th>
                        <th className="py-2.5 px-3 font-semibold">المواصفات (RAM/HDD)</th>
                        <th className="py-2.5 px-3 font-semibold">IP & MAC</th>
                        <th className="py-2.5 px-3 font-semibold">تاريخ الخروج</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/40">
                      {devicesList.map(dev => (
                        <tr key={dev.id} className="hover:bg-slate-700/20">
                          <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">
                            {dev.tag_code || '---'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-200">
                            <span className="inline-flex items-center gap-1">
                              <Laptop size={12} className="text-slate-400" />
                              {dev.device_type}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-300">
                            {dev.serial_number}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-300">
                            {[dev.ram, dev.hard_disk].filter(Boolean).join(' • ') || '---'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px]">
                            <div className="text-emerald-400">{dev.ip_address || '---'}</div>
                            <div className="text-slate-500 text-[10px]">{dev.mac_address || '---'}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-400 text-[11px]">
                            {dev.date_out || '---'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

