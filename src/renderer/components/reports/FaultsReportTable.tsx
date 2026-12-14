import React from 'react';
import { FaultRecord } from '../../../types';
import { Clock, CheckCircle2, Wrench, User, Building2, Truck, Monitor } from 'lucide-react';
import { getFaultStatusText, getFaultStatusBadgeClass } from '../../utils/faultStatusHelper';

interface FaultsReportTableProps {
  faults: Array<FaultRecord & { _locCode: string; _locName: string; _floor: number }>;
}

export const FaultsReportTable: React.FC<FaultsReportTableProps> = ({ faults }) => {
  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl shadow-xl overflow-hidden backdrop-blur-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-slate-900/90 text-slate-400 text-xs border-b border-slate-700">
              <th className="py-3 px-4 font-semibold">كود الباركود</th>
              <th className="py-3 px-4 font-semibold">المبنى / الموقع</th>
              <th className="py-3 px-4 font-semibold">الدور</th>
              <th className="py-3 px-4 font-semibold">توجيه الصيانة</th>
              <th className="py-3 px-4 font-semibold">وصف العطل</th>
              <th className="py-3 px-4 font-semibold">الفني المسؤول</th>
              <th className="py-3 px-4 font-semibold">تاريخ الاستلام</th>
              <th className="py-3 px-4 font-semibold text-center">حالة وحركة الجهاز</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50 text-xs">
            {faults.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  لا توجد سجلات أعطال مطابقة للبحث أو التصفية الحالية
                </td>
              </tr>
            ) : (
              faults.map(f => {
                const dest = f.destination || 'internal';
                return (
                  <tr key={f.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                      {f.tag_code || f.serial_number || '---'}
                    </td>
                    <td className="py-3 px-4 text-white font-semibold">
                      {f._locName}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      <span className="bg-slate-900/80 px-2 py-0.5 rounded text-[11px] border border-slate-700">
                        {f._floor ? `دور ${f._floor}` : 'دور 1'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {dest === 'hospital_workshop' && (
                        <span className="inline-flex items-center gap-1 bg-purple-950/70 text-purple-300 border border-purple-800/60 px-2 py-0.5 rounded text-[11px] font-bold">
                          <Building2 size={11} />
                          <span>ورشة النظم</span>
                        </span>
                      )}
                      {dest === 'external_repair' && (
                        <div className="flex flex-col gap-0.5">
                          <span className="inline-flex items-center gap-1 bg-cyan-950/70 text-cyan-300 border border-cyan-800/60 px-2 py-0.5 rounded text-[11px] font-bold w-fit">
                            <Truck size={11} />
                            <span>صيانة خارجية</span>
                          </span>
                          {f.external_vendor && (
                            <span className="text-[10px] text-slate-300">{f.external_vendor}</span>
                          )}
                        </div>
                      )}
                      {dest === 'internal' && (
                        <span className="inline-flex items-center gap-1 bg-amber-950/70 text-amber-300 border border-amber-800/60 px-2 py-0.5 rounded text-[11px] font-bold">
                          <Monitor size={11} />
                          <span>النظم</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-200 max-w-sm">
                      {f.fault_description}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-slate-300 bg-slate-900/80 px-2 py-0.5 rounded border border-slate-700">
                        <User size={11} className="text-amber-400" />
                        {f.recorded_by || f.recorded_by_username || '---'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                      {f.received_at || f.created_at ? new Date(f.received_at || f.created_at!).toLocaleDateString('ar-EG') : '---'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${getFaultStatusBadgeClass(f.status, dest)}`}>
                        {(f.status === 'completed' || f.status === 'returned_repaired') && <CheckCircle2 size={11} />}
                        {(f.status === 'in_progress' || f.status === 'out_for_repair') && <Clock size={11} />}
                        {f.status === 'pending' && <Wrench size={11} />}
                        <span>{getFaultStatusText(f.status, dest)}</span>
                      </span>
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
