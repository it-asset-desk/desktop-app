import React, { useRef, useEffect, useState } from 'react';
import { DeviceRecord } from '../../types';
import { renderLabelToCanvas, renderHandoverReceiptLabelToCanvas } from '../utils/labelCanvasRenderer';

interface Props {
  device: Partial<DeviceRecord>;
  headerTitle?: string;
  technicianName?: string;
  showReceiptPreview?: boolean;
}

export const LabelPreview: React.FC<Props> = ({
  device,
  headerTitle = 'DEVICE SERVICE TAG',
  technicianName = '',
  showReceiptPreview = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [previewMode, setPreviewMode] = useState<'tag' | 'receipt'>('tag');

  useEffect(() => {
    if (!canvasRef.current) return;
    if (showReceiptPreview && previewMode === 'receipt') {
      renderHandoverReceiptLabelToCanvas(
        canvasRef.current,
        {
          tag_code: device.tag_code,
          serial_number: device.serial_number,
          device_type: device.device_type,
          department: device.department,
          floor: device.floor,
          received_at: device.date_out || new Date().toISOString().slice(0, 10),
          technician_name: technicianName,
        },
        technicianName
      );
    } else {
      renderLabelToCanvas(canvasRef.current, device, headerTitle, technicianName);
    }
  }, [device, headerTitle, technicianName, showReceiptPreview, previewMode]);

  return (
    <div className="flex flex-col items-center">
      <div className="text-xs text-slate-400 mb-2 font-medium flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        معاينة حية دقيقة للملصق الحقيقي (50×28 مم)
      </div>

      {showReceiptPreview && (
        <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-700 p-1 rounded-xl mb-3">
          <button
            type="button"
            onClick={() => setPreviewMode('tag')}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              previewMode === 'tag'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ملصق الجهاز
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('receipt')}
            className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              previewMode === 'receipt'
                ? 'bg-amber-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ملصق إيصال الاستلام
          </button>
        </div>
      )}

      {/* Rendered exactly matching 203 DPI printer resolution (400x224 scaled to display size) */}
      <div className="p-2 bg-slate-900 border-2 border-slate-700 rounded-xl shadow-2xl">
        <canvas
          ref={canvasRef}
          width={400}
          height={224}
          className="w-[340px] h-[190px] rounded bg-white shadow-inner"
        />
      </div>

      <div className="text-[11px] text-slate-400 mt-2.5 font-medium flex items-center gap-1">
        <span className="text-emerald-400 font-bold">✓</span>
        دعم كامل للغة العربية والإنجليزية في كافة الخانات
      </div>
    </div>
  );
};
