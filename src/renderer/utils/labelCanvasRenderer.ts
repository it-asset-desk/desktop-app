import { DeviceRecord, FaultRecord } from '../../types';
import JsBarcode from 'jsbarcode';

export function renderLabelToCanvas(
  canvas: HTMLCanvasElement,
  device: Partial<DeviceRecord>,
  headerTitle: string,
  technicianName: string
) {
  // 50mm x 28mm @ 203 DPI = 400 x 224 pixels
  const width = 400;
  const height = 224;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Enforce Left-To-Right text direction so numbers, colons, and hardware specs never flip
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';

  // Background White
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Outer Border
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 6, 384, 212);

  // Header Title
  const title = (headerTitle || 'DEVICE SERVICE TAG').trim();
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText(title, 200, 16, 370);

  // Top Divider line
  ctx.beginPath();
  ctx.moveTo(12, 24);
  ctx.lineTo(388, 24);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Barcode Section (Code 128) - Enlarged height & width for effortless scanning
  const tagCode = (device.tag_code || device.serial_number || '00-0-000').trim();
  try {
    const barcodeCanvas = document.createElement('canvas');
    JsBarcode(barcodeCanvas, tagCode, {
      format: 'CODE128',
      width: 2,
      height: 44, // Significantly taller bars (increased from 28px to 44px)
      displayValue: false,
      margin: 0,
      background: '#FFFFFF',
      lineColor: '#000000',
    });

    const bx = Math.max(12, Math.round((width - barcodeCanvas.width) / 2));
    ctx.drawImage(barcodeCanvas, bx, 27);

    // Human readable Code under the barcode (Prominent & Bold)
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px Consolas, monospace';
    ctx.fillText(tagCode, 200, 84);
  } catch (err) {
    console.error('Barcode generation error:', err);
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px Consolas, monospace';
    ctx.fillText(tagCode, 200, 56);
  }

  // Divider line under barcode
  ctx.beginPath();
  ctx.moveTo(12, 94);
  ctx.lineTo(388, 94);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // -------------------------------------------------------------
  // Data Section (4 Rows) - Perfectly Symmetrical 2-Column Grid
  // Column 1 (Left):  Labels at X=14, Values at X=56 (max width 142px)
  // Column 2 (Right): Labels at X=206, Values at X=252 (max width 134px)
  // Row Heights: Y=106, Y=126, Y=146, Y=166 (Exactly 20px step)
  // -------------------------------------------------------------
  const col1LabelX = 14;
  const col1ValX = 56;
  const col1ValWidth = 142;

  const col2LabelX = 206;
  const col2ValX = 252;
  const col2ValWidth = 134;

  const labelFont = 'bold 12.5px Consolas, monospace';
  const valFont = 'bold 12.5px "Segoe UI", Arial, sans-serif';
  const monoValFont = 'bold 12.5px Consolas, monospace';

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';

  // --- Row 1 (Y = 106): S/N & TYP ---
  ctx.font = labelFont;
  ctx.fillText('S/N :', col1LabelX, 106);
  ctx.font = monoValFont;
  ctx.fillText(device.serial_number || '--------', col1ValX, 106, col1ValWidth);

  ctx.font = labelFont;
  ctx.fillText('TYP :', col2LabelX, 106);
  ctx.font = valFont;
  ctx.fillText(device.device_type || 'PC', col2ValX, 106, col2ValWidth);

  // --- Row 2 (Y = 126): Location (LOC) & Floor (FLR) ---
  const dept = (device.department || device.username || '--------').trim();
  const floorNumber = device.floor ? `دور ${device.floor}` : 'دور 1';

  ctx.font = labelFont;
  ctx.fillText('LOC :', col1LabelX, 126);
  ctx.font = valFont;
  ctx.fillText(dept, col1ValX, 126, col1ValWidth);

  ctx.font = labelFont;
  ctx.fillText('FLR :', col2LabelX, 126);
  ctx.font = valFont;
  ctx.fillText(floorNumber, col2ValX, 126, col2ValWidth);

  // --- Row 3 (Y = 146): OS & HW Specs (RAM / Hard Disk) ---
  const ramPart = device.ram ? device.ram.replace(/\s*GB/i, 'G').trim() : '';
  const hdPart = device.hard_disk ? device.hard_disk.trim() : '';
  const specs = [ramPart ? 'R:' + ramPart : '', hdPart ? 'H:' + hdPart : ''].filter(Boolean).join(' ');

  ctx.font = labelFont;
  ctx.fillText('OS  :', col1LabelX, 146);
  ctx.font = valFont;
  ctx.fillText(device.os_version || '--------', col1ValX, 146, col1ValWidth);

  ctx.font = labelFont;
  ctx.fillText('HW  :', col2LabelX, 146);
  ctx.font = monoValFont;
  ctx.fillText(specs || '--------', col2ValX, 146, col2ValWidth);

  // --- Row 4 (Y = 166): IP & MAC ---
  ctx.font = labelFont;
  ctx.fillText('IP  :', col1LabelX, 166);
  ctx.font = monoValFont;
  ctx.fillText(device.ip_address || '---.---.---.---', col1ValX, 166, col1ValWidth);

  ctx.font = labelFont;
  ctx.fillText('MAC :', col2LabelX, 166);
  ctx.font = monoValFont;
  ctx.fillText(device.mac_address || '--:--:--:--:--:--', col2ValX, 166, col2ValWidth);

  // Bottom Divider line above footer
  ctx.beginPath();
  ctx.moveTo(12, 178);
  ctx.lineTo(388, 178);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // --- Footer (Y = 197): Date Out (OUT) & Technician (TECH) ---
  ctx.font = labelFont;
  ctx.fillText('OUT :', col1LabelX, 197);
  ctx.font = monoValFont;
  ctx.fillText(device.date_out || new Date().toISOString().slice(0, 10), col1ValX, 197, col1ValWidth);

  if (technicianName) {
    ctx.font = labelFont;
    ctx.fillText('TECH:', col2LabelX, 197);
    ctx.font = valFont;
    ctx.fillText(technicianName, col2ValX, 197, col2ValWidth);
  }
}

export interface HandoverReceiptData {
  tag_code?: string;
  serial_number?: string;
  device_type?: string;
  department?: string;
  floor?: number | string;
  received_at?: string;
  fault_description?: string;
  technician_name?: string;
}

function formatDateOnly(rawDate?: string): string {
  if (!rawDate) return new Date().toISOString().slice(0, 10);
  const trimmed = rawDate.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return trimmed.slice(0, 10);
}

/**
 * Render Device Handover / Maintenance Receipt Sticker (50mm x 28mm @ 203 DPI = 400 x 224 px)
 * Printed when a new device is registered for the first time OR when a fault ticket is created.
 */
export function renderHandoverReceiptLabelToCanvas(
  canvas: HTMLCanvasElement,
  data: HandoverReceiptData,
  fallbackTechName = ''
) {
  const width = 400;
  const height = 224;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';

  // White background & outer border
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 6, 384, 212);

  // Inverted black header bar to clearly distinguish Receipt Sticker from Device Tag
  ctx.fillStyle = '#000000';
  ctx.fillRect(8, 6, 384, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 14.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('إيصال استلام جهاز - للصيانة', 200, 20, 372);

  // Barcode Section
  const tagCode = (data.tag_code || data.serial_number || '00-0-000').trim();
  ctx.fillStyle = '#000000';
  try {
    const barcodeCanvas = document.createElement('canvas');
    JsBarcode(barcodeCanvas, tagCode, {
      format: 'CODE128',
      width: 2,
      height: 36,
      displayValue: false,
      margin: 0,
      background: '#FFFFFF',
      lineColor: '#000000',
    });
    const bx = Math.max(12, Math.round((width - barcodeCanvas.width) / 2));
    ctx.drawImage(barcodeCanvas, bx, 38);

    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Consolas, monospace';
    ctx.fillText(tagCode, 200, 85);
  } catch {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Consolas, monospace';
    ctx.fillText(tagCode, 200, 62);
  }

  // Divider
  ctx.beginPath();
  ctx.moveTo(12, 95);
  ctx.lineTo(388, 95);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const labelFont = 'bold 12px Consolas, monospace';
  const valFont = 'bold 12px "Segoe UI", Arial, sans-serif';
  const monoValFont = 'bold 12px Consolas, monospace';

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';

  // Row 1: S/N & TYP
  ctx.font = labelFont;
  ctx.fillText('S/N :', 14, 109);
  ctx.font = monoValFont;
  ctx.fillText(data.serial_number || '--------', 56, 109, 142);

  ctx.font = labelFont;
  ctx.fillText('TYP :', 206, 109);
  ctx.font = valFont;
  ctx.fillText(data.device_type || 'PC', 250, 109, 134);

  // Row 2: LOC & FLR
  const dept = (data.department || '--------').trim();
  const floorNumber = data.floor ? `دور ${data.floor}` : 'دور 1';
  ctx.font = labelFont;
  ctx.fillText('LOC :', 14, 129);
  ctx.font = valFont;
  ctx.fillText(dept, 56, 129, 142);

  ctx.font = labelFont;
  ctx.fillText('FLR :', 206, 129);
  ctx.font = valFont;
  ctx.fillText(floorNumber, 250, 129, 134);

  // Row 3: Receipt Date & Tech
  const receiptDate = formatDateOnly(data.received_at);
  const tech = (data.technician_name || fallbackTechName || '').trim();
  ctx.font = labelFont;
  ctx.fillText('DATE:', 14, 149);
  ctx.font = monoValFont;
  ctx.fillText(receiptDate, 56, 149, 142);

  if (tech) {
    ctx.font = labelFont;
    ctx.fillText('TECH:', 206, 149);
    ctx.font = valFont;
    ctx.fillText(tech, 250, 149, 134);
  }

  // Row 4: Fault summary (if any) or Registration receipt note
  if (data.fault_description && data.fault_description.trim()) {
    ctx.font = labelFont;
    ctx.fillText('NOTE:', 14, 169);
    ctx.font = 'bold 11.5px "Segoe UI", Arial, sans-serif';
    ctx.fillText(data.fault_description.trim(), 56, 169, 328);
  } else {
    ctx.textAlign = 'center';
    ctx.font = 'bold 11.5px "Segoe UI", Arial, sans-serif';
    ctx.fillText('تسجيل جهاز جديد - إيصال استلام', 200, 169, 370);
  }

  // Bottom Divider & Handover Instruction
  ctx.beginPath();
  ctx.moveTo(12, 184);
  ctx.lineTo(388, 184);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('يُقدَّم هذا الملصق عند استلام الجهاز', 200, 201, 372);
}

/**
 * Render Device Repaired / Ready-for-Delivery Sticker (50mm x 28mm @ 203 DPI = 400 x 224 px)
 * Printed when a device fault has been repaired, showing repair status and repair date.
 */
export function renderRepairedLabelToCanvas(
  canvas: HTMLCanvasElement,
  fault: Partial<FaultRecord>,
  fallbackTechName = ''
) {
  const width = 400;
  const height = 224;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';

  // White background & outer border
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 6, 384, 212);

  // Inverted black header bar for Repaired status
  ctx.fillStyle = '#000000';
  ctx.fillRect(8, 6, 384, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 14.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('✓ تم إصلاح الجهاز - جاهز للتسليم', 200, 20, 372);

  // Barcode Section
  const tagCode = (fault.tag_code || fault.serial_number || '00-0-000').trim();
  ctx.fillStyle = '#000000';
  try {
    const barcodeCanvas = document.createElement('canvas');
    JsBarcode(barcodeCanvas, tagCode, {
      format: 'CODE128',
      width: 2,
      height: 34,
      displayValue: false,
      margin: 0,
      background: '#FFFFFF',
      lineColor: '#000000',
    });
    const bx = Math.max(12, Math.round((width - barcodeCanvas.width) / 2));
    ctx.drawImage(barcodeCanvas, bx, 38);

    ctx.textAlign = 'center';
    ctx.font = 'bold 15.5px Consolas, monospace';
    ctx.fillText(tagCode, 200, 83);
  } catch {
    ctx.textAlign = 'center';
    ctx.font = 'bold 15.5px Consolas, monospace';
    ctx.fillText(tagCode, 200, 60);
  }

  // Highlighted Repair Date Box
  const repairDate = formatDateOnly(fault.repaired_at);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 94, 368, 28);
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`تاريخ التصليح: ${repairDate}`, 200, 108, 356);

  const labelFont = 'bold 12px Consolas, monospace';
  const valFont = 'bold 12px "Segoe UI", Arial, sans-serif';
  const monoValFont = 'bold 12px Consolas, monospace';

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';

  // Row 1: S/N & TYP
  ctx.font = labelFont;
  ctx.fillText('S/N :', 14, 138);
  ctx.font = monoValFont;
  ctx.fillText(fault.serial_number || '--------', 56, 138, 142);

  ctx.font = labelFont;
  ctx.fillText('TYP :', 206, 138);
  ctx.font = valFont;
  ctx.fillText(fault.device_type || 'PC', 250, 138, 134);

  // Row 2: LOC & FLR
  const dept = (fault.department || '--------').trim();
  const floorNumber = fault.floor ? `دور ${fault.floor}` : 'دور 1';
  ctx.font = labelFont;
  ctx.fillText('LOC :', 14, 158);
  ctx.font = valFont;
  ctx.fillText(dept, 56, 158, 142);

  ctx.font = labelFont;
  ctx.fillText('FLR :', 206, 158);
  ctx.font = valFont;
  ctx.fillText(floorNumber, 250, 158, 134);

  // Row 3: Tech & Received Date
  const tech = (fault.recorded_by || fallbackTechName || '').trim();
  ctx.font = labelFont;
  ctx.fillText('IN  :', 14, 178);
  ctx.font = monoValFont;
  ctx.fillText(formatDateOnly(fault.received_at || fault.created_at), 56, 178, 142);

  if (tech) {
    ctx.font = labelFont;
    ctx.fillText('TECH:', 206, 178);
    ctx.font = valFont;
    ctx.fillText(tech, 250, 178, 134);
  }

  // Bottom Divider & Status Footer
  ctx.beginPath();
  ctx.moveTo(12, 190);
  ctx.lineTo(388, 190);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = 'bold 12.5px "Segoe UI", Arial, sans-serif';
  ctx.fillText('تم الفحص والإصلاح بنجاح - قسم النظم', 200, 204, 372);
}

/**
 * Convert Canvas to 1-bit Monochrome ZPL ~DG graphic string
 */
export function canvasToZPL(canvas: HTMLCanvasElement, copies = 1, darkness = 22): string {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  const widthBytes = Math.ceil(width / 8);
  const totalBytes = widthBytes * height;

  let hexStr = '';

  for (let y = 0; y < height; y++) {
    for (let bx = 0; bx < widthBytes; bx++) {
      let byteVal = 0;
      for (let bit = 0; bit < 8; bit++) {
        const px = bx * 8 + bit;
        if (px < width) {
          const idx = (y * width + px) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          // If dark pixel, set bit to 1 (black)
          if (r < 140 && g < 140 && b < 140) {
            byteVal |= 1 << (7 - bit);
          }
        }
      }
      hexStr += byteVal.toString(16).padStart(2, '0').toUpperCase();
    }
  }

  const printCopies = Math.max(1, Math.min(copies || 1, 999));

  return `
^XA
^PW${width}
^LL${height}
~SD${darkness}
^LH0,0
~DGLABEL.GRX,${totalBytes},${widthBytes},${hexStr}
^FO0,0^XGLABEL.GRX,1,1^FS
^PQ${printCopies},0,1,Y
^XZ
`.trim();
}

