import React, { useState } from 'react';
import { DeviceRecord, UserAccount } from '../../types';
import * as XLSX from 'xlsx';
import { renderLabelToCanvas, canvasToZPL } from '../utils/labelCanvasRenderer';
import { DeviceFilterBar } from './history/DeviceFilterBar';
import { DeviceTable } from './history/DeviceTable';
import { ReprintModal } from './history/ReprintModal';
import { useAlert } from './common/AlertContext';

interface Props {
  devices: DeviceRecord[];
  onRefresh: () => void;
  headerTitle: string;
  technicianName: string;
  currentUser?: UserAccount;
}

const DEVICE_TYPES = ['PC', 'Laptop', 'Printer', 'Switch/Router', 'Server', 'أخرى'];

export const DeviceHistory: React.FC<Props> = ({
  devices,
  onRefresh,
  headerTitle,
  technicianName,
  currentUser,
}) => {
  const { showSuccess, showError, showWarning } = useAlert();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Reprint Modal State
  const [printModalDevice, setPrintModalDevice] = useState<DeviceRecord | null>(null);
  const [copies, setCopies] = useState<number>(1);
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [printStatus, setPrintStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Filtered devices memoization / computation
  const filteredDevices = devices.filter(d => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch = 
      !term ||
      (d.tag_code && d.tag_code.toLowerCase().includes(term)) ||
      (d.serial_number && d.serial_number.toLowerCase().includes(term)) ||
      (d.department && d.department.toLowerCase().includes(term)) ||
      (d.office_location && d.office_location.toLowerCase().includes(term)) ||
      (d.username && d.username.toLowerCase().includes(term)) ||
      (d.ip_address && d.ip_address.toLowerCase().includes(term)) ||
      (d.mac_address && d.mac_address.toLowerCase().includes(term)) ||
      (d.os_version && d.os_version.toLowerCase().includes(term)) ||
      (d.ram && d.ram.toLowerCase().includes(term)) ||
      (d.hard_disk && d.hard_disk.toLowerCase().includes(term)) ||
      (d.notes && d.notes.toLowerCase().includes(term));

    const matchesType = filterType === 'ALL' || d.device_type === filterType;

    let matchesDate = true;
    if (startDate && d.date_out) {
      matchesDate = matchesDate && d.date_out >= startDate;
    }
    if (endDate && d.date_out) {
      matchesDate = matchesDate && d.date_out <= endDate;
    }

    return matchesSearch && matchesType && matchesDate;
  });

  const clearDateFilter = () => {
    setStartDate('');
    setEndDate('');
  };

  const openPrintModal = (device: DeviceRecord) => {
    setPrintModalDevice(device);
    setCopies(1);
    setPrintStatus(null);
  };

  const executePrint = async () => {
    if (!printModalDevice) return;
    setIsPrinting(true);
    setPrintStatus(null);
    try {
      const tempCanvas = document.createElement('canvas');
      renderLabelToCanvas(tempCanvas, printModalDevice, headerTitle, technicianName);
      const zpl = canvasToZPL(tempCanvas, copies);

      const res = await window.api.printZplDirect(zpl);
      if (res.success) {
        setPrintStatus({
          type: 'success',
          text: `تم إرسال أمر الطباعة بنجاح (${copies} ${copies === 1 ? 'ملصق' : 'ملصقات'})!`
        });
        setTimeout(() => {
          setPrintModalDevice(null);
        }, 1500);
      } else {
        setPrintStatus({
          type: 'error',
          text: `فشلت الطباعة: ${res.message || 'يرجى التأكد من اختيار طابعة Zebra من شاشة الإعدادات'}`
        });
      }
    } catch (err: any) {
      setPrintStatus({
        type: 'error',
        text: `حدث خطأ أثناء الطباعة: ${err.message}`
      });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    if (confirm('هل أنت متأكد من مسح هذا الجهاز من السجل؟')) {
      try {
        await window.api.deleteDevice(id);
        showSuccess('تم الحذف', 'تم حذف الجهاز بنجاح من قاعدة بيانات السيرفر');
        onRefresh();
      } catch (err: any) {
        showError('فشل الحذف من السيرفر', err.message);
      }
    }
  };

  const exportToExcel = () => {
    if (filteredDevices.length === 0) {
      showWarning('تنبيه', 'لا توجد بيانات مطابقة لتصديرها إلى ملف Excel');
      return;
    }

    const dataToExport = filteredDevices.map(d => ({
      'المعرف': d.id,
      'كود الباركود': d.tag_code || '',
      'نوع الجهاز': d.device_type,
      'السيريال': d.serial_number,
      'المكان / المستشفى': d.department || d.username || '',
      'الدور': d.floor ? `الدور ${d.floor}` : 'الدور 1',
      'النظام / الموديل': d.os_version,
      'الرامات (RAM)': d.ram || '',
      'الهارد (Hard Disk)': d.hard_disk || '',
      'IP': d.ip_address,
      'MAC': d.mac_address,
      'تاريخ التسجيل': d.date_out,
      'وصف العطل / ملاحظات الصيانة': d.notes || '',
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Devices');

    let filename = 'سجل_الأجهزة_والباركود';
    if (startDate && endDate) {
      filename += `_من_${startDate}_إلى_${endDate}`;
    } else if (startDate) {
      filename += `_بتاريخ_${startDate}`;
    } else {
      filename += `_${new Date().toISOString().slice(0, 10)}`;
    }

    XLSX.writeFile(wb, `${filename}.xlsx`);
  };

  return (
    <div className="space-y-4">
      {/* 1. Filter Bar Component */}
      <DeviceFilterBar
        searchTerm={searchTerm}
        filterType={filterType}
        startDate={startDate}
        endDate={endDate}
        deviceTypes={DEVICE_TYPES}
        totalCount={devices.length}
        filteredCount={filteredDevices.length}
        onSearchChange={setSearchTerm}
        onFilterTypeChange={setFilterType}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        onClearDates={clearDateFilter}
        onExportExcel={exportToExcel}
      />

      {/* 2. Device Table Component */}
      <DeviceTable
        devices={filteredDevices}
        currentUser={currentUser}
        onOpenPrintModal={openPrintModal}
        onDeleteDevice={handleDelete}
      />

      {/* 3. Isolated Reprint Modal Component */}
      <ReprintModal
        device={printModalDevice}
        copies={copies}
        isPrinting={isPrinting}
        printStatus={printStatus}
        headerTitle={headerTitle}
        technicianName={technicianName}
        onCopiesChange={setCopies}
        onPrint={executePrint}
        onClose={() => setPrintModalDevice(null)}
      />
    </div>
  );
};
