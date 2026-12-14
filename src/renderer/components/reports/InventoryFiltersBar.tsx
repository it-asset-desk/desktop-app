import React from 'react';
import { Search, Filter, Printer, Download, Eye } from 'lucide-react';
import { LOCATIONS_LIST } from '../../utils/locationsData';

interface InventoryFiltersBarProps {
  selectedBuilding: string;
  selectedFloor: string;
  selectedDeviceType: string;
  searchTerm: string;
  hideEmptyBuildings: boolean;
  filteredCount: number;
  onBuildingChange: (code: string) => void;
  onFloorChange: (floor: string) => void;
  onDeviceTypeChange: (type: string) => void;
  onSearchChange: (q: string) => void;
  onToggleHideEmpty: () => void;
  onPrintReport: () => void;
  onExportExcel: () => void;
}

export const InventoryFiltersBar: React.FC<InventoryFiltersBarProps> = ({
  selectedBuilding,
  selectedFloor,
  selectedDeviceType,
  searchTerm,
  hideEmptyBuildings,
  filteredCount,
  onBuildingChange,
  onFloorChange,
  onDeviceTypeChange,
  onSearchChange,
  onToggleHideEmpty,
  onPrintReport,
  onExportExcel,
}) => {
  const selectedBuildingObj = LOCATIONS_LIST.find(b => b.code === selectedBuilding);
  const floors = selectedBuildingObj 
    ? Array.from({ length: selectedBuildingObj.floorsCount }, (_, i) => i + 1)
    : [1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-xl backdrop-blur-sm space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Building Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">المبنى / الموقع:</label>
          <select
            value={selectedBuilding}
            onChange={e => onBuildingChange(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">جميع المباني والمواقع (27 موقع)</option>
            {LOCATIONS_LIST.map(loc => (
              <option key={loc.code} value={loc.code}>
                {loc.code} - {loc.name}
              </option>
            ))}
          </select>
        </div>

        {/* Floor Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">الدور:</label>
          <select
            value={selectedFloor}
            onChange={e => onFloorChange(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">جميع الأدوار</option>
            {floors.map(fl => (
              <option key={fl} value={String(fl)}>
                الدور {fl}
              </option>
            ))}
          </select>
        </div>

        {/* Device Type Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">نوع الجهاز:</label>
          <select
            value={selectedDeviceType}
            onChange={e => onDeviceTypeChange(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">جميع الأنواع</option>
            <option value="PC">كمبيوتر مكتبي (PC)</option>
            <option value="Laptop">لابتوب (Laptop)</option>
            <option value="Printer">طابعة (Printer)</option>
            <option value="Switch/Router">شبكة / راوتر</option>
            <option value="Server">سيرفر (Server)</option>
            <option value="أخرى">أخرى</option>
          </select>
        </div>

        {/* Search Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">بحث سريع:</label>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="كود، سيريال، مواصفات، IP..."
              value={searchTerm}
              onChange={e => onSearchChange(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-700/60 text-xs">
        <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={hideEmptyBuildings}
            onChange={onToggleHideEmpty}
            className="w-4 h-4 rounded text-cyan-600 focus:ring-0 cursor-pointer accent-cyan-500"
          />
          <Eye size={14} className="text-cyan-400" />
          <span>إخفاء المباني الفارغة من التقرير</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            onClick={onPrintReport}
            className="bg-slate-700 hover:bg-slate-600 text-white px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all text-xs"
          >
            <Printer size={14} />
            <span>طباعة التقرير (A4)</span>
          </button>

          <button
            onClick={onExportExcel}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all text-xs shadow-md shadow-emerald-900/30"
          >
            <Download size={14} />
            <span>تصدير إكسيل ({filteredCount})</span>
          </button>
        </div>
      </div>
    </div>
  );
};

