import React from 'react';
import { MapPin, Layers, Sparkles } from 'lucide-react';
import { LOCATIONS_LIST } from '../../utils/locationsData';

interface LocationFloorPickerProps {
  locationCode: string;
  floor: number;
  deviceSeq: number;
  availableFloors: number[];
  onLocationChange: (locCode: string) => void;
  onFloorChange: (floor: number) => void;
}

export const LocationFloorPicker: React.FC<LocationFloorPickerProps> = ({
  locationCode,
  floor,
  deviceSeq,
  availableFloors,
  onLocationChange,
  onFloorChange,
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Location Select */}
      <div>
        <div className="flex items-center justify-between h-5 mb-1.5">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <MapPin size={13} className="text-cyan-400" />
            <span>المكان / المستشفى</span>
            <span className="text-red-400 font-bold">*</span>
          </label>
          <span className="text-[10px] text-slate-500">{LOCATIONS_LIST.length} موقع متاح</span>
        </div>
        <select
          className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
          value={locationCode || '01'}
          onChange={e => onLocationChange(e.target.value)}
        >
          {LOCATIONS_LIST.map(loc => (
            <option key={loc.code} value={loc.code}>
              {loc.code} - {loc.name} ({loc.floorsCount} {loc.floorsCount === 1 ? 'دور' : 'أدوار'})
            </option>
          ))}
        </select>
      </div>

      {/* Floor & Automatic Sequence */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="flex items-center justify-between h-5 mb-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Layers size={13} className="text-cyan-400" />
              <span>رقم الدور</span>
              <span className="text-red-400 font-bold">*</span>
            </label>
          </div>
          <select
            className="w-full h-11 bg-slate-900 border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-cyan-500 transition-colors"
            value={floor || 1}
            onChange={e => onFloorChange(parseInt(e.target.value, 10) || 1)}
          >
            {availableFloors.map(fl => (
              <option key={fl} value={fl}>
                الدور {fl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between h-5 mb-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Sparkles size={13} className="text-emerald-400" />
              <span>رقم الجهاز</span>
            </label>
            <span className="text-[10px] text-emerald-400 font-mono">تلقائي ⚡</span>
          </div>
          <div 
            title="توليد رقم تسلسلي تلقائي لهذا الدور لضمان عدم التكرار"
            className="w-full h-11 bg-slate-900/90 border border-emerald-500/30 rounded-xl px-3 text-xs text-emerald-400 font-mono font-bold flex items-center justify-center shadow-inner select-none"
          >
            <span className="text-sm font-extrabold tracking-wider">
              #{String(deviceSeq || 1).padStart(3, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

