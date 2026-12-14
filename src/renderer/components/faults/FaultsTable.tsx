import React, { useState } from 'react';
import { FaultRecord, UserAccount, MaintenanceDestination, FaultStatus } from '../../../types';
import { Search, Download, Trash2, Clock, CheckCircle2, AlertCircle, Wrench, User, Building2, Truck, Monitor, Printer } from 'lucide-react';
import { getStatusOptionsForDestination, getFaultStatusText, getFaultStatusBadgeClass, getDefaultStatusForDestination } from '../../utils/faultStatusHelper';
import * as XLSX from 'xlsx';

interface FaultsTableProps {
  faults: FaultRecord[];
  filterSearch: string;
  currentUser: UserAccount;
  onFilterSearchChange: (val: string) => void;
  onUpdateStatus: (fault: FaultRecord, status: FaultStatus) => void;
  onUpdateDestination: (fault: FaultRecord, destination: MaintenanceDestination, externalVendor?: string, exitPermitNo?: string, newStatus?: FaultStatus) => void;
  onPrintReceiptLabel: (fault: FaultRecord) => void;
  onPrintRepairedLabel: (fault: FaultRecord) => void;
  onDeleteFault: (id: number) => void;
}

export const FaultsTable: React.FC<FaultsTableProps> = ({
  faults,
  filterSearch,
  currentUser,
  onFilterSearchChange,
  onUpdateStatus,
  onUpdateDestination,
  onPrintReceiptLabel,
  onPrintRepairedLabel,
  onDeleteFault,
}) => {
  const [destinationFilter, setDestinationFilter] = useState<'all' | MaintenanceDestination>('all');

  // Counts for tabs
  const countAll = faults.length;
  const countWorkshop = faults.filter(f => f.destination === 'hospital_workshop').length;
  const countExternal = faults.filter(f => f.destination === 'external_repair').length;
  const countInternal = faults.filter(f => !f.destination || f.destination === 'internal').length;

  const filteredFaults = faults.filter(f => {
    // 1. Destination tab filter
    if (destinationFilter !== 'all') {
      const dest = f.destination || 'internal';
      if (dest !== destinationFilter) return false;
    }

    // 2. Search query filter
    const q = filterSearch.trim().toLowerCase();
    if (!q) return true;
    const statusText = getFaultStatusText(f.status, f.destination).toLowerCase();
    return (
      (f.tag_code && f.tag_code.toLowerCase().includes(q)) ||
      (f.serial_number && f.serial_number.toLowerCase().includes(q)) ||
      (f.department && f.department.toLowerCase().includes(q)) ||
      (f.fault_description && f.fault_description.toLowerCase().includes(q)) ||
      (f.recorded_by && f.recorded_by.toLowerCase().includes(q)) ||
      (f.recorded_by_username && f.recorded_by_username.toLowerCase().includes(q)) ||
      (f.external_vendor && f.external_vendor.toLowerCase().includes(q)) ||
      (f.exit_permit_no && f.exit_permit_no.toLowerCase().includes(q)) ||
      statusText.includes(q)
    );
  });

  const handleDestinationSelectChange = (fault: FaultRecord, newDest: MaintenanceDestination) => {
    const suggestedStatus = getDefaultStatusForDestination(newDest);
    onUpdateDestination(fault, newDest, fault.external_vendor, fault.exit_permit_no, suggestedStatus);
  };

  const exportFaultsToExcel = () => {
    if (filteredFaults.length === 0) {
      alert('لا توجد بيانات أعطال لتصديرها');
      return;
    }

    const data = filteredFaults.map(f => {
      const destLabel = 
        f.destination === 'hospital_workshop' ? 'ورشة المستشفى' :
        f.destination === 'external_repair' ? 'صيانة خارجية' : 'صيانة داخلية بالمكتب';

      return {
        'المعرف': f.id,
        'كود الباركود': f.tag_code || '',
        'السيريال نمبر': f.serial_number || '',
        'المكان / المستشفى': f.department || '',
        'الدور': f.floor ? `الدور ${f.floor}` : '',
        'نوع الجهاز': f.device_type || '',
        'مسار وتوجيه الصيانة': destLabel,
        'جهة الصيانة الخارجية': f.external_vendor || '',
        'رقم إذن الخروج': f.exit_permit_no || '',
        'وصف العطل': f.fault_description,
        'حالة وحركة الجهاز': getFaultStatusText(f.status, f.destination),
        'الفني المسؤول': f.recorded_by || f.recorded_by_username || '',
        'تاريخ الاستلام': f.received_at || f.created_at || '',
      };
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Faults');
    const suffix = destinationFilter === 'all' ? 'الكل' : 
                   destinationFilter === 'hospital_workshop' ? 'ورشة_النظم' :
                   destinationFilter === 'external_repair' ? 'صيانة_خارجية' : 'النظم';
    XLSX.writeFile(wb, `تقرير_الأعطال_${suffix}_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl shadow-xl overflow-hidden backdrop-blur-sm">
      {/* Top Header */}
      <div className="p-5 border-b border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Clock size={18} className="text-amber-400" />
            سجل كروت الأعطال وتوجيه الأجهزة ({filteredFaults.length})
          </h3>
          <p className="text-xs text-slate-400 mt-1">متابعة دقيقة لحالة الأجهزة بالورشة، الإصلاح الخارجي، أو فحص المكتب</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="بحث بالكود، السيريال، الحالة، الورشة، التوكيل..."
              className="bg-slate-900 border border-slate-700 rounded-xl pr-9 pl-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500 w-64"
              value={filterSearch}
              onChange={e => onFilterSearchChange(e.target.value)}
            />
          </div>

          <button
            onClick={exportFaultsToExcel}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 text-xs transition-all shadow shadow-emerald-900/30 cursor-pointer"
          >
            <Download size={14} />
            <span>تصدير إكسيل</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs by Destination */}
      <div className="px-5 pt-3 pb-2 bg-slate-900/60 border-b border-slate-700/70 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-slate-400 ml-2">تصفية حسب المسار:</span>
        
        {/* All Tab */}
        <button
          onClick={() => setDestinationFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            destinationFilter === 'all'
              ? 'bg-slate-700 text-white shadow-sm border border-slate-600'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <span>جميع الأجهزة</span>
          <span className="bg-slate-900/80 px-2 py-0.5 rounded-full text-[10px] text-slate-300 font-mono">
            {countAll}
          </span>
        </button>

        {/* Hospital Workshop Tab */}
        <button
          onClick={() => setDestinationFilter('hospital_workshop')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            destinationFilter === 'hospital_workshop'
              ? 'bg-purple-600 text-white shadow-sm shadow-purple-900/40 border border-purple-500'
              : 'text-purple-300 hover:text-white hover:bg-purple-950/40 border border-purple-900/30'
          }`}
        >
          <Building2 size={13} />
          <span>ورشة النظم</span>
          <span className="bg-purple-950 px-2 py-0.5 rounded-full text-[10px] text-purple-200 font-mono border border-purple-800">
            {countWorkshop}
          </span>
        </button>

        {/* External Repair Tab */}
        <button
          onClick={() => setDestinationFilter('external_repair')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            destinationFilter === 'external_repair'
              ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-900/40 border border-cyan-500'
              : 'text-cyan-300 hover:text-white hover:bg-cyan-950/40 border border-cyan-900/30'
          }`}
        >
          <Truck size={13} />
          <span>صيانة خارجية (بالخارج)</span>
          <span className="bg-cyan-950 px-2 py-0.5 rounded-full text-[10px] text-cyan-200 font-mono border border-cyan-800">
            {countExternal}
          </span>
        </button>

        {/* Internal Tab */}
        <button
          onClick={() => setDestinationFilter('internal')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            destinationFilter === 'internal'
              ? 'bg-amber-600 text-white shadow-sm shadow-amber-900/40 border border-amber-500'
              : 'text-amber-300 hover:text-white hover:bg-amber-950/40 border border-amber-900/30'
          }`}
        >
          <Monitor size={13} />
          <span>النظم</span>
          <span className="bg-amber-950 px-2 py-0.5 rounded-full text-[10px] text-amber-200 font-mono border border-amber-800">
            {countInternal}
          </span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-900/90 text-slate-400 text-xs border-b border-slate-700">
              <th className="py-3 px-4 font-semibold">كود الباركود</th>
              <th className="py-3 px-4 font-semibold">المكان والدور</th>
              <th className="py-3 px-4 font-semibold">مسار الصيانة</th>
              <th className="py-3 px-4 font-semibold">وصف العطل</th>
              <th className="py-3 px-4 font-semibold">الفني المستلم</th>
              <th className="py-3 px-4 font-semibold">تاريخ الاستلام</th>
              <th className="py-3 px-4 font-semibold">حالة وحركة الجهاز</th>
              <th className="py-3 px-4 font-semibold text-center">إجراء</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50 text-xs">
            {filteredFaults.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  {destinationFilter === 'hospital_workshop' && 'لا توجد أجهزة محولة لورشة النظم حالياً'}
                  {destinationFilter === 'external_repair' && 'لا توجد أجهزة مسجلة في الصيانة الخارجية حالياً'}
                  {destinationFilter === 'internal' && 'لا توجد أجهزة مسجلة بالنظم حالياً'}
                  {destinationFilter === 'all' && 'لا توجد كروت أعطال مسجلة حالياً'}
                </td>
              </tr>
            ) : (
              filteredFaults.map(fault => {
                const dest = fault.destination || 'internal';
                const statusOptions = getStatusOptionsForDestination(dest);

                return (
                  <tr key={fault.id} className="hover:bg-slate-700/30 transition-colors">
                    {/* Barcode Tag */}
                    <td className="py-3 px-4">
                      <span className="font-mono text-cyan-400 font-bold bg-cyan-950/60 border border-cyan-800/50 px-2 py-0.5 rounded text-xs block w-fit">
                        {fault.tag_code || fault.serial_number || '---'}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5 font-mono">
                        {fault.device_type} {fault.serial_number ? `(${fault.serial_number})` : ''}
                      </span>
                    </td>

                    {/* Location & Floor */}
                    <td className="py-3 px-4 text-slate-200">
                      <div className="font-semibold">{fault.department || '---'}</div>
                      <div className="text-[10px] text-slate-400">{fault.floor ? `دور ${fault.floor}` : 'دور 1'}</div>
                    </td>

                    {/* Maintenance Destination (Interactive Dropdown + Info) */}
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <select
                          value={dest}
                          onChange={e => handleDestinationSelectChange(fault, e.target.value as MaintenanceDestination)}
                          className={`text-xs font-bold rounded-lg px-2 py-1 border transition-colors focus:outline-none cursor-pointer ${
                            dest === 'hospital_workshop'
                              ? 'bg-purple-950/70 text-purple-300 border-purple-700/70'
                              : dest === 'external_repair'
                              ? 'bg-cyan-950/70 text-cyan-300 border-cyan-700/70'
                              : 'bg-amber-950/70 text-amber-300 border-amber-700/70'
                          }`}
                        >
                          <option value="internal">💻 النظم</option>
                          <option value="hospital_workshop">🏥 ورشة النظم</option>
                          <option value="external_repair">🚚 صيانة خارجية (بالخارج)</option>
                        </select>

                        {/* Editable info for external repair */}
                        {dest === 'external_repair' && (
                          <div className="mt-1.5 p-2 bg-slate-900/90 border border-cyan-800/60 rounded-xl space-y-1.5 text-right min-w-[190px]">
                            <div className="flex items-center gap-1 text-[10px] text-cyan-400 font-bold">
                              <Truck size={11} />
                              <span>بيانات الصيانة الخارجية:</span>
                            </div>
                            <div>
                              <input
                                key={`vendor-${fault.id}-${fault.external_vendor}`}
                                type="text"
                                placeholder="اسم التوكيل / المركز..."
                                defaultValue={fault.external_vendor || ''}
                                onBlur={e => {
                                  if (e.target.value !== (fault.external_vendor || '')) {
                                    onUpdateDestination(fault, 'external_repair', e.target.value, fault.exit_permit_no);
                                  }
                                }}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    (e.target as HTMLInputElement).blur();
                                  }
                                }}
                                className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded px-2 py-1 text-[11px] text-white focus:outline-none placeholder:text-slate-500"
                              />
                            </div>
                            <div>
                              <input
                                key={`permit-${fault.id}-${fault.exit_permit_no}`}
                                type="text"
                                placeholder="رقم إذن الخروج..."
                                defaultValue={fault.exit_permit_no || ''}
                                onBlur={e => {
                                  if (e.target.value !== (fault.exit_permit_no || '')) {
                                    onUpdateDestination(fault, 'external_repair', fault.external_vendor, e.target.value);
                                  }
                                }}
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    (e.target as HTMLInputElement).blur();
                                  }
                                }}
                                className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-500 rounded px-2 py-1 text-[11px] text-white focus:outline-none placeholder:text-slate-500 font-mono"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Fault Description */}
                    <td className="py-3 px-4 text-slate-200 max-w-xs truncate" title={fault.fault_description}>
                      {fault.fault_description}
                    </td>

                    {/* Recorded By */}
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-slate-300 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-700">
                        <User size={11} className="text-amber-400" />
                        {fault.recorded_by || fault.recorded_by_username || '---'}
                      </span>
                    </td>

                    {/* Received & Repaired Dates */}
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                      <div>
                        {fault.received_at || fault.created_at ? new Date(fault.received_at || fault.created_at!).toLocaleDateString('ar-EG') : '---'}
                      </div>
                      {(fault.status === 'completed' || fault.status === 'returned_repaired') && fault.repaired_at && (
                        <div className="text-[10px] text-emerald-400 font-bold mt-0.5 flex items-center gap-1">
                          <CheckCircle2 size={10} />
                          <span>تصليح: {new Date(fault.repaired_at).toLocaleDateString('ar-EG')}</span>
                        </div>
                      )}
                    </td>

                    {/* Dynamic Status Dropdown based on Destination */}
                    <td className="py-3 px-4">
                      <select
                        value={fault.status}
                        onChange={e => onUpdateStatus(fault, e.target.value as FaultStatus)}
                        className={`text-xs font-bold rounded-lg px-2.5 py-1 border transition-colors focus:outline-none cursor-pointer ${getFaultStatusBadgeClass(fault.status, dest)}`}
                      >
                        {statusOptions.map(opt => (
                          <option key={opt.value} value={opt.value} className="bg-slate-900 text-white">
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {/* Print Handover Receipt Sticker */}
                        <button
                          type="button"
                          onClick={() => onPrintReceiptLabel(fault)}
                          title="طباعة ملصق إيصال استلام الجهاز"
                          className="px-2 py-1 text-[11px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Printer size={12} />
                          <span>إيصال</span>
                        </button>

                        {/* Print Repaired Sticker (when fault is resolved) */}
                        {(fault.status === 'completed' || fault.status === 'returned_repaired') && (
                          <button
                            type="button"
                            onClick={() => onPrintRepairedLabel(fault)}
                            title="طباعة استيكر تم الإصلاح وتاريخ التصليح"
                            className="px-2 py-1 text-[11px] font-bold bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/50 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                          >
                            <CheckCircle2 size={12} />
                            <span>استيكر الإصلاح</span>
                          </button>
                        )}

                        {(!currentUser || currentUser.role === 'admin') && (
                          <button
                            type="button"
                            onClick={() => onDeleteFault(fault.id!)}
                            title="حذف كارت العطل"
                            className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
