import React from 'react';
import { Search, Download, Calendar, X, Filter } from 'lucide-react';

interface DeviceFilterBarProps {
  searchTerm: string;
  filterType: string;
  startDate: string;
  endDate: string;
  deviceTypes: string[];
  totalCount: number;
  filteredCount: number;
  onSearchChange: (val: string) => void;
  onFilterTypeChange: (val: string) => void;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onClearDates: () => void;
  onExportExcel: () => void;
}

export const DeviceFilterBar: React.FC<DeviceFilterBarProps> = ({
  searchTerm,
  filterType,
  startDate,
  endDate,
  deviceTypes,
  totalCount,
  filteredCount,
  onSearchChange,
  onFilterTypeChange,
  onStartDateChange,
  onEndDateChange,
  onClearDates,
  onExportExcel,
}) => {
  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 mb-6 shadow-xl backdrop-blur-sm space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="بحث بالكود الموحد، السيريال، المكان، IP، أو المواصفات..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl pr-10 pl-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
            value={searchTerm}
            onChange={e => onSearchChange(e.target.value)}
          />
        </div>

        {/* Filter by Device Type */}
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-slate-400" />
          <select
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
            value={filterType}
            onChange={e => onFilterTypeChange(e.target.value)}
          >
            <option value="ALL">جميع الأجهزة ({totalCount})</option>
            {deviceTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        {/* Export to Excel Button */}
        <button
          onClick={onExportExcel}
          className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm transition-all shadow-md shadow-emerald-900/30 whitespace-nowrap"
        >
          <Download size={16} />
          <span>تصدير إكسيل ({filteredCount})</span>
        </button>
      </div>

      {/* Date Range Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-700/60 text-xs text-slate-300">
        <div className="flex items-center gap-1.5 font-medium">
          <Calendar size={14} className="text-cyan-400" />
          <span>تصفية حسب تاريخ الخروج:</span>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-slate-400">من:</label>
          <input
            type="date"
            value={startDate}
            onChange={e => onStartDateChange(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-slate-400">إلى:</label>
          <input
            type="date"
            value={endDate}
            onChange={e => onEndDateChange(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
        {(startDate || endDate) && (
          <button
            onClick={onClearDates}
            className="flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 bg-rose-950/40 border border-rose-800/40 px-2 py-1 rounded-lg transition-colors"
          >
            <X size={12} />
            <span>إلغاء تصفية التاريخ</span>
          </button>
        )}
      </div>
    </div>
  );
};

