import React, { useState, useEffect, useRef } from 'react';
import { DeviceRecord, UserAccount, FaultRecord, MaintenanceDestination, FaultStatus } from '../../types';
import { CheckCircle, AlertCircle } from 'lucide-react';
import { cleanScannedBarcode, getEnglishCharFromCode } from '../utils/scannerHelper';
import { getDefaultStatusForDestination } from '../utils/faultStatusHelper';
import {
  renderHandoverReceiptLabelToCanvas,
  renderRepairedLabelToCanvas,
  canvasToZPL
} from '../utils/labelCanvasRenderer';
import { FaultScannerCard } from './faults/FaultScannerCard';
import { MatchedDeviceCard } from './faults/MatchedDeviceCard';
import { FaultTicketForm } from './faults/FaultTicketForm';
import { FaultsTable } from './faults/FaultsTable';
import { useAlert } from './common/AlertContext';
import { useLoading } from './common/LoadingOverlay';

interface Props {
  devices: DeviceRecord[];
  currentUser: UserAccount;
  onNavigateToNewDevice: (scannedSerial?: string) => void;
  onPrintDeviceLabel: (device: DeviceRecord) => void;
}

export const FaultsTab: React.FC<Props> = ({ 
  devices, 
  currentUser, 
  onNavigateToNewDevice,
  onPrintDeviceLabel
}) => {
  const [scanQuery, setScanQuery] = useState('');
  const [scannedFeedback, setScannedFeedback] = useState(false);
  const [matchedDevice, setMatchedDevice] = useState<DeviceRecord | null>(null);
  const [notFoundQuery, setNotFoundQuery] = useState<string | null>(null);

  const { showSuccess, showError } = useAlert();
  const { showLoading, hideLoading } = useLoading();

  // Fault form state
  const [faultDesc, setFaultDesc] = useState('');
  const [destination, setDestination] = useState<MaintenanceDestination>('internal');
  const [faultStatus, setFaultStatus] = useState<FaultStatus>('in_progress');
  const [externalVendor, setExternalVendor] = useState('');
  const [exitPermitNo, setExitPermitNo] = useState('');
  const [printReceiptOnCreate, setPrintReceiptOnCreate] = useState(true);

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Faults list state
  const [faults, setFaults] = useState<FaultRecord[]>([]);
  const [filterSearch, setFilterSearch] = useState('');

  const scanInputRef = useRef<HTMLInputElement>(null);
  const faultInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scanInputRef.current?.focus();
  }, []);

  const loadFaults = async () => {
    try {
      const data = await window.api.getFaults();
      setFaults(data);
    } catch (err) {
      console.error('Failed to load faults:', err);
    }
  };

  useEffect(() => {
    loadFaults();
  }, []);

  // Global barcode scanner listener
  useEffect(() => {
    let scanBuffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA';

      if (isInput && activeEl === faultInputRef.current) {
        return;
      }

      const now = Date.now();
      const diff = now - lastKeyTime;
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (scanBuffer.length >= 3) {
          handleSearch(scanBuffer);
          scanBuffer = '';
        }
      } else {
        const char = getEnglishCharFromCode(e.code, e.key, e.shiftKey);
        if (char && char.length === 1) {
          if (diff > 150) {
            scanBuffer = char;
          } else {
            scanBuffer += char;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [devices]);

  const handleSearch = (rawVal: string) => {
    const cleaned = cleanScannedBarcode(rawVal).toUpperCase();
    if (!cleaned) return;

    setScanQuery(cleaned);
    setStatusMsg(null);

    // Look for matching device by tag_code or serial_number
    const found = devices.find(d => {
      const dTag = cleanScannedBarcode(d.tag_code || '').toUpperCase();
      const dSerial = cleanScannedBarcode(d.serial_number || '').toUpperCase();
      return dTag === cleaned || dSerial === cleaned;
    });

    if (found) {
      setMatchedDevice(found);
      setNotFoundQuery(null);
      setScannedFeedback(true);
      setTimeout(() => {
        setScannedFeedback(false);
        faultInputRef.current?.focus();
      }, 800);
    } else {
      setMatchedDevice(null);
      setNotFoundQuery(cleaned);
    }
  };

  const handleClear = () => {
    setScanQuery('');
    setMatchedDevice(null);
    setNotFoundQuery(null);
    setFaultDesc('');
    setDestination('internal');
    setFaultStatus('in_progress');
    setExternalVendor('');
    setExitPermitNo('');
    setStatusMsg(null);
    scanInputRef.current?.focus();
  };

  const handleDestinationChange = (newDest: MaintenanceDestination) => {
    setDestination(newDest);
    setFaultStatus(getDefaultStatusForDestination(newDest));
  };

  const handleCreateFault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faultDesc.trim()) {
      setStatusMsg({ type: 'error', text: 'يرجى كتابة وصف العطل أو سبب الاستلام' });
      return;
    }

    if (destination === 'external_repair' && !externalVendor.trim()) {
      setStatusMsg({ type: 'error', text: 'يرجى تحديد اسم المركز أو الشركة الخارجية التي سيتوجه إليها الجهاز' });
      return;
    }

    setLoading(true);
    setStatusMsg(null);
    showLoading('جاري تسجيل كارت العطل على خادم قاعدة البيانات المركزي...');

    try {
      const newFault: FaultRecord = {
        device_id: matchedDevice?.id,
        tag_code: matchedDevice?.tag_code || (notFoundQuery ? notFoundQuery : scanQuery),
        serial_number: matchedDevice?.serial_number || scanQuery,
        department: matchedDevice?.department || '',
        floor: matchedDevice?.floor,
        device_type: matchedDevice?.device_type || 'PC',
        fault_description: faultDesc.trim(),
        destination,
        external_vendor: destination === 'external_repair' ? externalVendor.trim() : undefined,
        exit_permit_no: destination === 'external_repair' && exitPermitNo.trim() ? exitPermitNo.trim() : undefined,
        recorded_by: currentUser.name || currentUser.username,
        recorded_by_username: currentUser.username,
        status: faultStatus,
        received_at: new Date().toISOString(),
      };

      await window.api.addFault(newFault);

      let receiptPrinted = false;
      if (printReceiptOnCreate) {
        try {
          const receiptCanvas = document.createElement('canvas');
          renderHandoverReceiptLabelToCanvas(
            receiptCanvas,
            {
              tag_code: newFault.tag_code,
              serial_number: newFault.serial_number,
              device_type: newFault.device_type,
              department: newFault.department,
              floor: newFault.floor,
              received_at: newFault.received_at,
              fault_description: newFault.fault_description,
              technician_name: newFault.recorded_by,
            },
            currentUser.name || currentUser.username
          );
          const zpl = canvasToZPL(receiptCanvas, 1);
          const printRes = await window.api.printZplDirect(zpl);
          if (printRes.success) {
            receiptPrinted = true;
          } else {
            showError('تم تسجيل العطل ولكن فشلت طباعة إيصال الاستلام', printRes.message || 'تأكد من إعدادات الطابعة');
          }
        } catch (printErr: any) {
          showError('تم تسجيل العطل ولكن فشلت طباعة إيصال الاستلام', printErr?.message || 'خطأ غير متوقع في الطباعة');
        }
      }

      setStatusMsg({
        type: 'success',
        text: receiptPrinted
          ? '✅ تم تسجيل كارت العطل وطباعة ملصق إيصال الاستلام بنجاح!'
          : '✅ تم تسجيل كارت العطل وتوجيه الجهاز بنجاح!'
      });
      showSuccess(
        receiptPrinted ? 'تم التسجيل وطباعة الإيصال' : 'تم تسجيل العطل بالسيرفر',
        `تم حفظ كارت العطل بنجاح للجهاز [${newFault.tag_code || newFault.serial_number}]${receiptPrinted ? ' وطباعة ملصق إيصال الاستلام' : ''}`
      );
      setFaultDesc('');
      setDestination('internal');
      setFaultStatus('in_progress');
      setExternalVendor('');
      setExitPermitNo('');
      setMatchedDevice(null);
      setNotFoundQuery(null);
      setScanQuery('');
      await loadFaults();
      scanInputRef.current?.focus();
    } catch (err: any) {
      const errorMsg = err.message || 'حدث خطأ أثناء حفظ كارت العطل بالسيرفر';
      setStatusMsg({ type: 'error', text: errorMsg });
      showError('فشل تسجيل كارت العطل بالسيرفر', errorMsg);
    } finally {
      setLoading(false);
      hideLoading();
    }
  };

  const handlePrintReceiptSticker = async (fault: FaultRecord) => {
    try {
      const receiptCanvas = document.createElement('canvas');
      renderHandoverReceiptLabelToCanvas(
        receiptCanvas,
        {
          tag_code: fault.tag_code,
          serial_number: fault.serial_number,
          device_type: fault.device_type,
          department: fault.department,
          floor: fault.floor,
          received_at: fault.received_at || fault.created_at,
          fault_description: fault.fault_description,
          technician_name: fault.recorded_by,
        },
        currentUser.name || currentUser.username
      );
      const zpl = canvasToZPL(receiptCanvas, 1);
      const res = await window.api.printZplDirect(zpl);
      if (res.success) {
        showSuccess('تمت طباعة إيصال الاستلام', `تم طباعة ملصق استلام الجهاز [${fault.tag_code || fault.serial_number}] بنجاح.`);
      } else {
        showError('فشلت طباعة إيصال الاستلام', res.message || 'تأكد من توصيل الطابعة');
      }
    } catch (err: any) {
      showError('فشلت طباعة إيصال الاستلام', err?.message || 'حدث خطأ أثناء الطباعة');
    }
  };

  const handlePrintRepairedSticker = async (fault: FaultRecord) => {
    try {
      const repairedCanvas = document.createElement('canvas');
      renderRepairedLabelToCanvas(
        repairedCanvas,
        {
          ...fault,
          repaired_at: fault.repaired_at || new Date().toISOString(),
        },
        currentUser.name || currentUser.username
      );
      const zpl = canvasToZPL(repairedCanvas, 1);
      const res = await window.api.printZplDirect(zpl);
      if (res.success) {
        showSuccess('تمت طباعة استيكر الإصلاح', `تم طباعة ملصق (تم الإصلاح) للجهاز [${fault.tag_code || fault.serial_number}] بنجاح.`);
      } else {
        showError('فشلت طباعة استيكر الإصلاح', res.message || 'تأكد من توصيل الطابعة');
      }
    } catch (err: any) {
      showError('فشلت طباعة استيكر الإصلاح', err?.message || 'حدث خطأ أثناء الطباعة');
    }
  };

  const handleUpdateStatus = async (fault: FaultRecord, newStatus: FaultStatus) => {
    try {
      const isResolved = newStatus === 'completed' || newStatus === 'returned_repaired';
      const repairedAt = isResolved ? (fault.repaired_at || new Date().toISOString()) : fault.repaired_at;
      await window.api.updateFault({
        ...fault,
        status: newStatus,
        repaired_at: repairedAt,
      });
      await loadFaults();
      if (isResolved) {
        showSuccess(
          'تم تحديث الحالة إلى (تم الإصلاح)',
          `تم تسجيل تاريخ التصليح للجهاز [${fault.tag_code || fault.serial_number}]. يمكنك الآن طباعة استيكر الإصلاح من الجدول.`
        );
      }
    } catch (err) {
      console.error('Failed to update fault status:', err);
    }
  };

  const handleUpdateDestination = async (
    fault: FaultRecord, 
    newDestination: MaintenanceDestination, 
    externalVendor?: string, 
    exitPermitNo?: string,
    suggestedStatus?: FaultStatus
  ) => {
    try {
      await window.api.updateFault({
        ...fault,
        destination: newDestination,
        status: suggestedStatus || fault.status,
        external_vendor: externalVendor !== undefined ? externalVendor : fault.external_vendor,
        exit_permit_no: exitPermitNo !== undefined ? exitPermitNo : fault.exit_permit_no,
      });
      await loadFaults();
    } catch (err) {
      console.error('Failed to update fault destination:', err);
    }
  };

  const handleDeleteFault = async (id: number) => {
    if (confirm('هل أنت متأكد من حذف كارت هذا العطل؟')) {
      try {
        await window.api.deleteFault(id);
        await loadFaults();
      } catch (err) {
        console.error('Failed to delete fault:', err);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Barcode Scanner Bar */}
      <FaultScannerCard
        scanQuery={scanQuery}
        scannedFeedback={scannedFeedback}
        scanInputRef={scanInputRef}
        onQueryChange={setScanQuery}
        onSearch={handleSearch}
        onClear={handleClear}
      />

      {statusMsg && (
        <div className={`p-4 rounded-xl flex items-center gap-3 text-sm ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
            : 'bg-red-500/10 border border-red-500/30 text-red-400'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* 2. Matched Device Card / Not Found Card */}
      <MatchedDeviceCard
        matchedDevice={matchedDevice}
        notFoundQuery={notFoundQuery}
        onNavigateToNewDevice={onNavigateToNewDevice}
        onPrintDeviceLabel={onPrintDeviceLabel}
      />

      {/* 3. Fault Ticket Registration Form */}
      {(matchedDevice || notFoundQuery || scanQuery) && (
        <FaultTicketForm
          faultDesc={faultDesc}
          faultStatus={faultStatus}
          destination={destination}
          externalVendor={externalVendor}
          exitPermitNo={exitPermitNo}
          loading={loading}
          currentUser={currentUser}
          matchedDevice={matchedDevice}
          faultInputRef={faultInputRef}
          onDescChange={setFaultDesc}
          onStatusChange={setFaultStatus}
          onDestinationChange={handleDestinationChange}
          onExternalVendorChange={setExternalVendor}
          onExitPermitNoChange={setExitPermitNo}
          printReceiptOnCreate={printReceiptOnCreate}
          onPrintReceiptChange={setPrintReceiptOnCreate}
          onSubmit={handleCreateFault}
        />
      )}

      {/* 4. Faults History Table */}
      <FaultsTable
        faults={faults}
        filterSearch={filterSearch}
        currentUser={currentUser}
        onFilterSearchChange={setFilterSearch}
        onUpdateStatus={handleUpdateStatus}
        onUpdateDestination={handleUpdateDestination}
        onPrintReceiptLabel={handlePrintReceiptSticker}
        onPrintRepairedLabel={handlePrintRepairedSticker}
        onDeleteFault={handleDeleteFault}
      />
    </div>
  );
};
