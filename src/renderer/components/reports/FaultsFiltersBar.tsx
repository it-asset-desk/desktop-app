import React from 'react';
import { Search, Filter, Printer, Download, Calendar } from 'lucide-react';
import { LOCATIONS_LIST } from '../../utils/locationsData';

interface FaultsFiltersBarProps {
  faultBuilding: string;
  faultDestination: string;
  faultStatus: string;
  faultStartDate: string;
  faultEndDate: string;
  faultSearch: string;
  filteredCount: number;
  onBuildingChange: (val: string) => void;
  onDestinationChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onSearchChange: (val: string) => void;
  onPrintReport: () => void;
  onExportExcel: () => void;
}

export const FaultsFiltersBar: React.FC<FaultsFiltersBarProps> = ({
  faultBuilding,
  faultDestination,
  faultStatus,
  faultStartDate,
  faultEndDate,
  faultSearch,
  filteredCount,
  onBuildingChange,
  onDestinationChange,
  onStatusChange,
  onStartDateChange,
  onEndDateChange,
  onSearchChange,
  onPrintReport,
  onExportExcel,
}) => {
  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-xl backdrop-blur-sm space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        {/* Building Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">المبنى / الموقع:</label>
          <select
            value={faultBuilding}
            onChange={e => onBuildingChange(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">جميع المباني والمواقع</option>
            {LOCATIONS_LIST.map(loc => (
              <option key={loc.code} value={loc.code}>
                {loc.code} - {loc.name}
              </option>
            ))}
          </select>
        </div>

        {/* Destination Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">توجيه الصيانة / المسار:</label>
          <select
            value={faultDestination}
            onChange={e => onDestinationChange(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">جميع المسارات</option>
            <option value="hospital_workshop">🏥 ورشة النظم</option>
            <option value="external_repair">🚚 صيانة خارجية (بالخارج)</option>
            <option value="internal">💻 النظم</option>
          </select>
        </div>

        {/* Status Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">حالة وحركة الجهاز:</label>
          <select
            value={faultStatus}
            onChange={e => onStatusChange(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
          >
            <option value="ALL">جميع الحالات</option>
            <option value="out_for_repair">📤 خرج للورشة / بالخارج</option>
            <option value="returned_repaired">✅ تمت العودة - تم الإصلاح</option>
            <option value="returned_unrepaired">⚠️ تمت العودة - تعذر الإصلاح</option>
            <option value="in_progress">⚙️ قيد الفحص بالمكتب</option>
            <option value="completed">✅ تم الإصلاح وجاهز (بالمكتب)</option>
            <option value="pending">⏳ في الانتظار</option>
          </select>
        </div>

        {/* Search Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">بحث سريع:</label>
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="كود، سيريال، عطل، جهة..."
              value={faultSearch}
              onChange={e => onSearchChange(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl pr-9 pl-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Date Filter & Export Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-700/60 text-xs text-slate-300">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-medium">
            <Calendar size={14} className="text-amber-400" />
            <span>الفترة:</span>
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-slate-400">من:</label>
            <input
              type="date"
              value={faultStartDate}
              onChange={e => onStartDateChange(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-slate-400">إلى:</label>
            <input
              type="date"
              value={faultEndDate}
              onChange={e => onEndDateChange(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onPrintReport}
            className="bg-slate-700 hover:bg-slate-600 text-white px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all text-xs"
          >
            <Printer size={14} />
            <span>طباعة تقرير الأعطال</span>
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
