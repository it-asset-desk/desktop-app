import React from 'react';
import { UserAccount, DeviceRecord, MaintenanceDestination, FaultStatus } from '../../../types';
import { Wrench, User, RefreshCw, Send, Building2, Truck, Monitor, FileText, Printer } from 'lucide-react';
import { getStatusOptionsForDestination } from '../../utils/faultStatusHelper';

interface FaultTicketFormProps {
  faultDesc: string;
  faultStatus: FaultStatus;
  destination: MaintenanceDestination;
  externalVendor: string;
  exitPermitNo: string;
  loading: boolean;
  currentUser: UserAccount;
  matchedDevice: DeviceRecord | null;
  faultInputRef: React.RefObject<HTMLTextAreaElement | null>;
  printReceiptOnCreate: boolean;
  onPrintReceiptChange: (val: boolean) => void;
  onDescChange: (val: string) => void;
  onStatusChange: (status: FaultStatus) => void;
  onDestinationChange: (dest: MaintenanceDestination) => void;
  onExternalVendorChange: (val: string) => void;
  onExitPermitNoChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const FaultTicketForm: React.FC<FaultTicketFormProps> = ({
  faultDesc,
  faultStatus,
  destination,
  externalVendor,
  exitPermitNo,
  loading,
  currentUser,
  matchedDevice,
  faultInputRef,
  printReceiptOnCreate,
  onPrintReceiptChange,
  onDescChange,
  onStatusChange,
  onDestinationChange,
  onExternalVendorChange,
  onExitPermitNoChange,
  onSubmit,
}) => {
  const statusOptions = getStatusOptionsForDestination(destination);

  return (
    <form onSubmit={onSubmit} className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl backdrop-blur-sm space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Wrench size={18} className="text-amber-400" />
          بيانات العطل وتوجيه الصيانة
        </h3>

        {/* Current technician badge */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-700/80 px-3 py-1 rounded-xl text-xs">
          <User size={13} className="text-amber-400" />
          <span className="text-slate-400">الفني المسؤول:</span>
          <span className="text-white font-bold">{currentUser.name || currentUser.username}</span>
          <span className="text-amber-400 font-mono text-[10px]">@{currentUser.username}</span>
        </div>
      </div>

      {/* Maintenance Destination Selector */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-slate-300">
          مسار وتوجيه الجهاز للإصلاح <span className="text-amber-400 font-bold">*</span>
        </label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. Internal */}
          <button
            type="button"
            onClick={() => onDestinationChange('internal')}
            className={`flex items-start gap-3 p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
              destination === 'internal'
                ? 'bg-amber-500/15 border-amber-500 text-white shadow-lg shadow-amber-950/20 ring-1 ring-amber-500/50'
                : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-600 hover:bg-slate-900'
            }`}
          >
            <div className={`p-2 rounded-lg mt-0.5 ${destination === 'internal' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'}`}>
              <Monitor size={18} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-bold flex items-center justify-between">
                <span>النظم</span>
                {destination === 'internal' && <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-bold">محدد</span>}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">يتم الإصلاح بقسم النظم</p>
            </div>
          </button>

          {/* 2. Hospital Workshop */}
          <button
            type="button"
            onClick={() => onDestinationChange('hospital_workshop')}
            className={`flex items-start gap-3 p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
              destination === 'hospital_workshop'
                ? 'bg-purple-500/15 border-purple-500 text-white shadow-lg shadow-purple-950/20 ring-1 ring-purple-500/50'
                : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-600 hover:bg-slate-900'
            }`}
          >
            <div className={`p-2 rounded-lg mt-0.5 ${destination === 'hospital_workshop' ? 'bg-purple-500 text-white font-bold' : 'bg-slate-800 text-slate-400'}`}>
              <Building2 size={18} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-bold flex items-center justify-between">
                <span>ورشة النظم</span>
                {destination === 'hospital_workshop' && <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full font-bold">محدد</span>}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">تحويل لورشة النظم المركزية</p>
            </div>
          </button>

          {/* 3. External Repair */}
          <button
            type="button"
            onClick={() => onDestinationChange('external_repair')}
            className={`flex items-start gap-3 p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
              destination === 'external_repair'
                ? 'bg-cyan-500/15 border-cyan-500 text-white shadow-lg shadow-cyan-950/20 ring-1 ring-cyan-500/50'
                : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-600 hover:bg-slate-900'
            }`}
          >
            <div className={`p-2 rounded-lg mt-0.5 ${destination === 'external_repair' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'}`}>
              <Truck size={18} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-bold flex items-center justify-between">
                <span>صيانة خارجية (بالخارج)</span>
                {destination === 'external_repair' && <span className="text-[10px] bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded-full font-bold">محدد</span>}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">إرسال لشركة أو توكيل خارجي</p>
            </div>
          </button>
        </div>
      </div>

      {/* External Repair Details (Only if external_repair) */}
      {destination === 'external_repair' && (
        <div className="bg-cyan-950/20 border border-cyan-700/40 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
            <Truck size={15} />
            <span>بيانات إرسال الجهاز للصيانة الخارجية:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                اسم المركز / التوكيل الخارجي <span className="text-cyan-400">*</span>
              </label>
              <input
                type="text"
                placeholder="مثال: توكيل ديل / شركة النور للالكترونيات"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                value={externalVendor}
                onChange={e => onExternalVendorChange(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                رقم إذن الخروج / السند
              </label>
              <div className="relative">
                <FileText className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="مثال: إذن رقم 1402 أو إيصال استلام"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pr-9 pl-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                  value={exitPermitNo}
                  onChange={e => onExitPermitNoChange(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fault Description Textarea */}
      <div>
        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
          وصف عطل الجهاز بالتفصيل <span className="text-red-400 font-bold">*</span>
        </label>
        <textarea
          ref={faultInputRef}
          rows={3}
          placeholder="مثال: الجهاز لا يفتح باور / تم تغيير باور سبلاي / الشاشة لا تعرض بيانات / تنزيل نسخة ويندوز 11 وتحديث برامج..."
          className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3.5 text-sm text-white focus:outline-none focus:border-amber-500 transition-colors"
          value={faultDesc}
          onChange={e => onDescChange(e.target.value)}
        />
      </div>

      {/* Print Handover Receipt Option */}
      <label className="flex items-center gap-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 cursor-pointer hover:bg-amber-500/15 transition-colors select-none">
        <input
          type="checkbox"
          checked={printReceiptOnCreate}
          onChange={e => onPrintReceiptChange(e.target.checked)}
          className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
        />
        <Printer size={15} className="text-amber-400 shrink-0" />
        <span className="text-xs font-semibold text-amber-200">
          طباعة <span className="text-amber-400 font-bold">ملصق إيصال استلام الجهاز</span> تلقائياً عند تسجيل العطل
        </span>
      </label>

      {/* Dynamic Status Selection based on Destination */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 font-semibold">حالة الجهاز / الحركة:</span>
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1.5 rounded-xl border border-slate-700">
            {statusOptions.map(opt => {
              const isSelected = faultStatus === opt.value;
              let selectedStyle = 'bg-amber-600 text-white shadow';
              if (opt.value === 'completed' || opt.value === 'returned_repaired') {
                selectedStyle = 'bg-emerald-600 text-white shadow';
              } else if (opt.value === 'returned_unrepaired') {
                selectedStyle = 'bg-rose-600 text-white shadow';
              } else if (opt.value === 'out_for_repair') {
                selectedStyle = destination === 'hospital_workshop' 
                  ? 'bg-purple-600 text-white shadow' 
                  : 'bg-cyan-600 text-white shadow';
              } else if (opt.value === 'pending') {
                selectedStyle = 'bg-slate-700 text-white shadow border border-slate-500';
              }

              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onStatusChange(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? selectedStyle
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !faultDesc.trim()}
          className="bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl text-sm transition-all shadow-lg shadow-amber-900/30 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          {loading ? <RefreshCw className="animate-spin" size={16} /> : <Send size={16} />}
          <span>تسجيل كارت العطل في المنظومة</span>
        </button>
      </div>
    </form>
  );
};
