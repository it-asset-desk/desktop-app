import React from 'react';
import { DeviceRecord, FaultRecord } from '../../../types';
import { getFaultStatusText } from '../../utils/faultStatusHelper';
import { LocationInfo } from '../../utils/locationsData';

interface PrintableReportLayoutProps {
  reportType: 'inventory' | 'faults';
  title: string;
  generatedAt: string;
  inventoryGroups?: Array<{
    building: LocationInfo;
    totalDevices: number;
    floors: Record<number, Array<DeviceRecord & { _locCode: string; _locName: string; _floor: number; _seq: number }>>;
  }>;
  faultsList?: Array<FaultRecord & { _locCode: string; _locName: string; _floor: number }>;
}

export const PrintableReportLayout: React.FC<PrintableReportLayoutProps> = ({
  reportType,
  title,
  generatedAt,
  inventoryGroups = [],
  faultsList = [],
}) => {
  return (
    <div className="hidden print:block print:w-full print:bg-white print:text-black p-6 font-sans">
      <div className="border-b-2 border-black pb-4 mb-6 flex justify-between items-center text-black">
        <div>
          <h1 className="text-xl font-bold">{title}</h1>
          <p className="text-xs text-gray-600 mt-1">تاريخ ووقت الطباعة: {generatedAt}</p>
        </div>
        <div className="text-left text-xs font-mono">
          <div>منظومة الباركود وإدارة العهد</div>
        </div>
      </div>

      {reportType === 'inventory' ? (
        <div className="space-y-6">
          {inventoryGroups.map(grp => (
            <div key={grp.building.code} className="mb-6 page-break-inside-avoid">
              <h2 className="text-sm font-bold bg-gray-100 p-2 border border-gray-300">
                {grp.building.code} - {grp.building.name} (إجمالي: {grp.totalDevices} جهاز)
              </h2>
              {Object.entries(grp.floors).map(([flNum, devList]) => {
                if (devList.length === 0) return null;
                return (
                  <div key={flNum} className="mt-3">
                    <h3 className="text-xs font-semibold text-gray-700 mb-1">الدور {flNum}:</h3>
                    <table className="w-full text-right text-[10px] border-collapse border border-gray-300">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-300">
                          <th className="p-1 border border-gray-300">كود الباركود</th>
                          <th className="p-1 border border-gray-300">نوع الجهاز</th>
                          <th className="p-1 border border-gray-300">السيريال</th>
                          <th className="p-1 border border-gray-300">المواصفات (RAM/HDD)</th>
                          <th className="p-1 border border-gray-300">IP / MAC</th>
                          <th className="p-1 border border-gray-300">تاريخ التسجيل</th>
                        </tr>
                      </thead>
                      <tbody>
                        {devList.map(d => (
                          <tr key={d.id} className="border-b border-gray-200">
                            <td className="p-1 border border-gray-300 font-mono font-bold">{d.tag_code}</td>
                            <td className="p-1 border border-gray-300">{d.device_type}</td>
                            <td className="p-1 border border-gray-300 font-mono">{d.serial_number}</td>
                            <td className="p-1 border border-gray-300">{[d.ram, d.hard_disk].filter(Boolean).join(' • ')}</td>
                            <td className="p-1 border border-gray-300 font-mono">{d.ip_address}</td>
                            <td className="p-1 border border-gray-300">{d.date_out}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <div>
          <table className="w-full text-right text-[10px] border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-300">
                <th className="p-1.5 border border-gray-300">كود الباركود</th>
                <th className="p-1.5 border border-gray-300">المكان / المبنى</th>
                <th className="p-1.5 border border-gray-300">الدور</th>
                <th className="p-1.5 border border-gray-300">توجيه الصيانة</th>
                <th className="p-1.5 border border-gray-300">وصف العطل</th>
                <th className="p-1.5 border border-gray-300">الفني</th>
                <th className="p-1.5 border border-gray-300">الحالة</th>
                <th className="p-1.5 border border-gray-300">تاريخ الاستلام</th>
              </tr>
            </thead>
            <tbody>
              {faultsList.map(f => {
                const destLabel = 
                  f.destination === 'hospital_workshop' ? 'ورشة النظم' :
                  f.destination === 'external_repair' ? `صيانة خارجية ${f.external_vendor ? `(${f.external_vendor})` : ''}` : 'النظم';

                return (
                  <tr key={f.id} className="border-b border-gray-200">
                    <td className="p-1.5 border border-gray-300 font-mono font-bold">{f.tag_code || f.serial_number}</td>
                    <td className="p-1.5 border border-gray-300">{f._locName}</td>
                    <td className="p-1.5 border border-gray-300">{f._floor ? `دور ${f._floor}` : 'دور 1'}</td>
                    <td className="p-1.5 border border-gray-300 font-semibold">{destLabel}</td>
                    <td className="p-1.5 border border-gray-300">{f.fault_description}</td>
                    <td className="p-1.5 border border-gray-300">{f.recorded_by || f.recorded_by_username}</td>
                    <td className="p-1.5 border border-gray-300 font-semibold">
                      {getFaultStatusText(f.status, f.destination)}
                    </td>
                    <td className="p-1.5 border border-gray-300">
                      {f.received_at || f.created_at ? new Date(f.received_at || f.created_at!).toLocaleDateString('ar-EG') : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
