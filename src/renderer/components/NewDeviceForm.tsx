import React, { useState, useEffect, useRef } from 'react';
import { DeviceRecord, FaultRecord, MaintenanceDestination, UserAccount } from '../../types';
import { LabelPreview } from './LabelPreview';
import { CheckCircle, AlertCircle, FileUp, Wrench } from 'lucide-react';
import { cleanScannedBarcode, getEnglishCharFromCode } from '../utils/scannerHelper';
import { renderLabelToCanvas, renderHandoverReceiptLabelToCanvas, canvasToZPL } from '../utils/labelCanvasRenderer';
import { getDefaultStatusForDestination } from '../utils/faultStatusHelper';
import { 
  LOCATIONS_LIST, 
  generateTagCode, 
  parseTagCode, 
  getNextDeviceSeq, 
  getLocationByCode 
} from '../utils/locationsData';

import { TagCodeCard } from './device-form/TagCodeCard';
import { LocationFloorPicker } from './device-form/LocationFloorPicker';
import { DeviceIdentityRow } from './device-form/DeviceIdentityRow';
import { HardwareSpecsRow } from './device-form/HardwareSpecsRow';
import { NetworkSpecsRow } from './device-form/NetworkSpecsRow';
import { FormActionButtons } from './device-form/FormActionButtons';
import { useAlert } from './common/AlertContext';
import { useLoading } from './common/LoadingOverlay';

interface Props {
  devices?: DeviceRecord[];
  currentUser?: UserAccount;
  onSaved: () => void;
  headerTitle: string;
  technicianName: string;
  initialSerial?: string;
}

const DEVICE_TYPES = [
  'كمبيوتر مكتبي (PC)',
  'لابتوب (Laptop)',
  'طابعة (Printer)',
  'جهاز شبكة (Switch/Router)',
  'سيرفر (Server)',
  'أخرى'
];

export const NewDeviceForm: React.FC<Props> = ({
  devices = [],
  currentUser,
  onSaved,
  headerTitle,
  technicianName,
  initialSerial
}) => {
  const initialLoc = LOCATIONS_LIST[0];
  const initialFloor = 1;
  const initialSeq = getNextDeviceSeq(devices, initialLoc.code, initialFloor);
  const initialTagCode = generateTagCode(initialLoc.code, initialFloor, initialSeq);

  const { showSuccess, showError } = useAlert();
  const { showLoading, hideLoading } = useLoading();

  const [formData, setFormData] = useState<Partial<DeviceRecord>>({
    device_type: 'PC',
    location_code: initialLoc.code,
    department: initialLoc.name,
    floor: initialFloor,
    device_seq: initialSeq,
    tag_code: initialTagCode,
    office_location: '',
    serial_number: initialSerial || '',
    os_version: '',
    ram: '',
    hard_disk: '',
    ip_address: '',
    mac_address: '',
    notes: '',
    date_out: new Date().toISOString().slice(0, 10),
  });

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [scannedFeedback, setScannedFeedback] = useState(false);
  const [copies, setCopies] = useState<number>(1);
  const [printHandoverReceipt, setPrintHandoverReceipt] = useState<boolean>(true);
  const [openFaultTicket, setOpenFaultTicket] = useState<boolean>(false);
  const [initialFaultDesc, setInitialFaultDesc] = useState<string>('');
  const [initialFaultDest, setInitialFaultDest] = useState<MaintenanceDestination>('internal');
  const [initialExternalVendor, setInitialExternalVendor] = useState<string>('');
  const [initialExitPermitNo, setInitialExitPermitNo] = useState<string>('');

  const serialInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync initialSerial if passed from another tab
  useEffect(() => {
    if (initialSerial) {
      setFormData(prev => ({ ...prev, serial_number: initialSerial }));
    }
  }, [initialSerial]);

  // Focus serial input on mount
  useEffect(() => {
    serialInputRef.current?.focus();
  }, []);

  // Recalculate device sequence when location or floor changes
  useEffect(() => {
    const locCode = formData.location_code || '01';
    const currentFloor = Number(formData.floor) || 1;
    const nextSeq = getNextDeviceSeq(devices, locCode, currentFloor);
    const newTag = generateTagCode(locCode, currentFloor, nextSeq);

    setFormData(prev => {
      const isExistingDevice = devices.some(d => d.tag_code === prev.tag_code);
      if (isExistingDevice) return prev;

      return {
        ...prev,
        device_seq: nextSeq,
        tag_code: newTag,
      };
    });
  }, [devices, formData.location_code, formData.floor]);

  // Location selector handler
  const handleLocationChange = (newLocCode: string) => {
    const locInfo = getLocationByCode(newLocCode) || LOCATIONS_LIST[0];
    const currentFloor = Number(formData.floor) || 1;
    const validFloor = currentFloor > locInfo.floorsCount ? 1 : currentFloor;
    const nextSeq = getNextDeviceSeq(devices, newLocCode, validFloor);
    const newTag = generateTagCode(newLocCode, validFloor, nextSeq);

    setFormData(prev => ({
      ...prev,
      location_code: newLocCode,
      department: locInfo.name,
      floor: validFloor,
      device_seq: nextSeq,
      tag_code: newTag,
    }));
  };

  // Floor selector handler
  const handleFloorChange = (newFloor: number) => {
    const locCode = formData.location_code || '01';
    const nextSeq = getNextDeviceSeq(devices, locCode, newFloor);
    const newTag = generateTagCode(locCode, newFloor, nextSeq);

    setFormData(prev => ({
      ...prev,
      floor: newFloor,
      device_seq: nextSeq,
      tag_code: newTag,
    }));
  };

  // Process raw scanned barcode / QR Code / serial
  const processScannedInput = (rawVal: string) => {
    const cleaned = cleanScannedBarcode(rawVal);
    if (!cleaned) return;

    // 0. Check if this is a Multi-Spec Payload from our Scanner Script (QR Code)!
    // Format: PCINFO|SN:...|OS:...|RAM:...|HDD:...|IP:...|MAC:...
    if (rawVal.includes('PCINFO|') || rawVal.includes('|SN:') || cleaned.includes('PCINFO') || cleaned.includes('|SN:')) {
      const sourceStr = rawVal.includes('PCINFO') ? rawVal : cleaned;
      const parts = sourceStr.split('|');
      let newSerial = '';
      let newOs = '';
      let newRam = '';
      let newHdd = '';
      let newIp = '';
      let newMac = '';

      parts.forEach(p => {
        const colonIdx = p.indexOf(':');
        if (colonIdx > -1) {
          const key = p.substring(0, colonIdx).trim().toUpperCase();
          const val = p.substring(colonIdx + 1).trim();
          if (key === 'SN') newSerial = val;
          if (key === 'OS') newOs = val;
          if (key === 'RAM') newRam = val;
          if (key === 'HDD') newHdd = val;
          if (key === 'IP') newIp = val;
          if (key === 'MAC') newMac = val;
        }
      });

      if (newSerial || newRam || newHdd || newIp) {
        setFormData(prev => ({
          ...prev,
          serial_number: newSerial || prev.serial_number,
          os_version: newOs || prev.os_version,
          ram: newRam || prev.ram,
          hard_disk: newHdd || prev.hard_disk,
          ip_address: newIp || prev.ip_address,
          mac_address: newMac || prev.mac_address,
        }));
        setScannedFeedback(true);
        setStatusMsg({
          type: 'success',
          text: `⚡ تم مسح وقراءة كافة مواصفات الجهاز من الـ QR بنجاح! [S/N: ${newSerial} | RAM: ${newRam} | HDD: ${newHdd}]`
        });
        setTimeout(() => setScannedFeedback(false), 3500);
        return;
      }
    }

    // 0.B Check if this is a 1D Linear Barcode specs payload: PC*SERIAL*RAM*HDD*IP
    if (rawVal.startsWith('PC*') || cleaned.startsWith('PC*')) {
      const sourceStr = rawVal.startsWith('PC*') ? rawVal : cleaned;
      const parts = sourceStr.split('*');
      const newSerial = parts[1] || '';
      const newRam = parts[2] ? (parts[2].includes('GB') ? parts[2] : parts[2].replace(/G$/i, ' GB')) : '';
      const newHdd = parts[3] ? (parts[3].includes('HDD') ? parts[3] : parts[3].replace(/HDD$/i, ' HDD')) : '';
      const newIp = parts[4] || '';

      setFormData(prev => ({
        ...prev,
        serial_number: newSerial || prev.serial_number,
        ram: newRam || prev.ram,
        hard_disk: newHdd || prev.hard_disk,
        ip_address: newIp || prev.ip_address,
      }));

      setScannedFeedback(true);
      setStatusMsg({
        type: 'success',
        text: `⚡ تم قراءة مواصفات الجهاز من الباركود الخطي (1D Barcode) بنجاح! [S/N: ${newSerial} | RAM: ${newRam} | HDD: ${newHdd}]`
      });
      setTimeout(() => setScannedFeedback(false), 3500);
      return;
    }

    // 1. Device exists in DB?
    const upperCleaned = cleaned.toUpperCase();
    const existing = devices.find(d => {
      const dTag = cleanScannedBarcode(d.tag_code || '').toUpperCase();
      const dSerial = cleanScannedBarcode(d.serial_number || '').toUpperCase();
      return dTag === upperCleaned || dSerial === upperCleaned;
    });

    if (existing) {
      setFormData({
        ...existing,
        id: undefined,
        notes: '',
        date_out: new Date().toISOString().slice(0, 10),
      });
      setScannedFeedback(true);
      setStatusMsg({
        type: 'success',
        text: `✅ تم التعرف على الجهاز من السجل [كود: ${existing.tag_code || existing.serial_number}]! تم استرجاع بيانات المكان والمواصفات تلقائياً.`
      });
      setTimeout(() => setScannedFeedback(false), 3000);
      return;
    }

    // 2. Barcode asset tag pattern?
    const parsed = parseTagCode(upperCleaned);
    if (parsed) {
      const loc = getLocationByCode(parsed.locationCode);
      setFormData(prev => ({
        ...prev,
        tag_code: upperCleaned,
        location_code: parsed.locationCode,
        floor: parsed.floor,
        device_seq: parsed.seq,
        department: loc?.name || prev.department || '',
      }));
      setScannedFeedback(true);
      setStatusMsg({
        type: 'success',
        text: `تم قراءة كود الباركود: ${upperCleaned} (${loc?.name || ''} - دور ${parsed.floor})`
      });
      setTimeout(() => setScannedFeedback(false), 2500);
      serialInputRef.current?.focus();
      return;
    }

    // 3. Hardware serial number
    setFormData(prev => ({ ...prev, serial_number: upperCleaned }));
    setScannedFeedback(true);
    setStatusMsg({
      type: 'success',
      text: `تم التقاط السيريال نمبر: ${upperCleaned}`
    });
    setTimeout(() => setScannedFeedback(false), 2000);
  };

  // Import specifications file (.txt or .json) created by our script
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      // Check if JSON format
      if (content.trim().startsWith('{')) {
        try {
          const obj = JSON.parse(content);
          setFormData(prev => ({
            ...prev,
            serial_number: obj.serial_number || obj.sn || prev.serial_number,
            os_version: obj.os_version || obj.os || prev.os_version,
            ram: obj.ram || prev.ram,
            hard_disk: obj.hard_disk || obj.hdd || prev.hard_disk,
            ip_address: obj.ip_address || obj.ip || prev.ip_address,
            mac_address: obj.mac_address || obj.mac || prev.mac_address,
          }));
          setStatusMsg({
            type: 'success',
            text: `✅ تم استيراد مواصفات الجهاز من ملف JSON (${file.name}) بنجاح!`
          });
          return;
        } catch {}
      }

      // Parse structured text report
      let sn = '', os = '', ram = '', hdd = '', ip = '', mac = '';
      const lines = content.split('\n');
      lines.forEach(line => {
        const lower = line.toLowerCase();
        if (lower.includes('serial number') || lower.includes('السيريال')) {
          sn = line.split(':')[1]?.trim() || '';
        } else if (lower.includes('os version') || lower.includes('نظام التشغيل')) {
          os = line.split(':')[1]?.trim() || '';
        } else if (lower.includes('ram') || lower.includes('الرامات')) {
          ram = line.split(':')[1]?.trim() || '';
        } else if (lower.includes('storage') || lower.includes('الهارد')) {
          hdd = line.split(':')[1]?.trim() || '';
        } else if (lower.includes('ip address') || lower.includes('عنوان الشبكة')) {
          ip = line.split(':')[1]?.trim() || '';
        } else if (lower.includes('mac address') || lower.includes('الماك')) {
          mac = line.split(':')[1]?.trim() || '';
        }
      });

      if (sn || ram || hdd || ip) {
        setFormData(prev => ({
          ...prev,
          serial_number: sn || prev.serial_number,
          os_version: os || prev.os_version,
          ram: ram || prev.ram,
          hard_disk: hdd || prev.hard_disk,
          ip_address: ip || prev.ip_address,
          mac_address: mac || prev.mac_address,
        }));
        setStatusMsg({
          type: 'success',
          text: `✅ تم استيراد مواصفات الجهاز من التقرير (${file.name}) بنجاح!`
        });
      } else {
        setStatusMsg({
          type: 'error',
          text: 'لم يتم العثور على بيانات مواصفات متوافقة في هذا الملف.'
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Global barcode scanner listener
  useEffect(() => {
    let scanBuffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput = activeEl?.tagName === 'INPUT' || activeEl?.tagName === 'TEXTAREA';

      if (isInput && activeEl !== serialInputRef.current) {
        return;
      }

      const now = Date.now();
      const diff = now - lastKeyTime;
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (scanBuffer.length >= 3) {
          processScannedInput(scanBuffer);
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
  }, [devices, formData]);

  const handleSerialKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      processScannedInput(formData.serial_number || '');
    }
  };

  const handleSerialChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const englishVal = cleanScannedBarcode(rawVal);
    setFormData(prev => ({ ...prev, serial_number: englishVal }));
  };

  const handleMacChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.toUpperCase().replace(/[^A-F0-9]/g, '');
    if (val.length > 12) val = val.substring(0, 12);
    const parts = val.match(/.{1,2}/g);
    const formatted = parts ? parts.join(':') : val;
    setFormData(prev => ({ ...prev, mac_address: formatted }));
  };

  const handleSaveAndPrint = async (shouldPrint: boolean) => {
    const serial = (formData.serial_number || '').trim();
    const dept = (formData.department || '').trim();
    const os = (formData.os_version || '').trim();
    const ip = (formData.ip_address || '').trim();
    const mac = (formData.mac_address || '').trim();
    const dateOut = (formData.date_out || '').trim();

    if (!serial) {
      setStatusMsg({ type: 'error', text: 'يرجى إدخال السيريال نمبر للجهاز أو مسحه بالسكانر.' });
      serialInputRef.current?.focus();
      return;
    }
    if (!dept) {
      setStatusMsg({ type: 'error', text: 'يرجى تحديد المكان أو المستشفى.' });
      return;
    }
    if (!os) {
      setStatusMsg({ type: 'error', text: 'يرجى إدخال نظام التشغيل / الموديل.' });
      return;
    }
    if (!ip) {
      setStatusMsg({ type: 'error', text: 'يرجى إدخال عنوان الشبكة (IP Address).' });
      return;
    }
    if (!mac) {
      setStatusMsg({ type: 'error', text: 'يرجى إدخال الماك أدرس (MAC Address).' });
      return;
    }
    if (!dateOut) {
      setStatusMsg({ type: 'error', text: 'يرجى تحديد تاريخ التسجيل.' });
      return;
    }

    if (openFaultTicket) {
      if (!initialFaultDesc.trim()) {
        setStatusMsg({ type: 'error', text: 'يرجى كتابة وصف العطل لفتح كارت الصيانة.' });
        return;
      }
      if (initialFaultDest === 'external_repair' && !initialExternalVendor.trim()) {
        setStatusMsg({ type: 'error', text: 'يرجى تحديد اسم المركز أو التوكيل الخارجي.' });
        return;
      }
    }

    const finalTagCode = (formData.tag_code || generateTagCode(
      formData.location_code || '01',
      Number(formData.floor) || 1,
      Number(formData.device_seq) || 1
    )).trim();

    // Prevent duplicate device registration (Serial / Tag Code / MAC Address)
    const duplicateBySerial = devices.find(
      d => (d.serial_number || '').trim().toLowerCase() === serial.toLowerCase()
    );
    if (duplicateBySerial) {
      const msg = `هذا الجهاز مسجل بالفعل! السيريال (${serial}) مسجل مسبقاً بكود [${duplicateBySerial.tag_code || 'بدون كود'}] في (${duplicateBySerial.department || 'غير محدد'}).`;
      setStatusMsg({ type: 'error', text: msg });
      showError('جهاز مسجل مسبقاً', msg);
      serialInputRef.current?.focus();
      return;
    }

    const duplicateByTag = devices.find(
      d => (d.tag_code || '').trim().toLowerCase() === finalTagCode.toLowerCase()
    );
    if (duplicateByTag) {
      const msg = `الكود الموحد (${finalTagCode}) مسجل بالفعل لجهاز آخر (سيريال: ${duplicateByTag.serial_number || 'غير محدد'}) في (${duplicateByTag.department || 'غير محدد'}).`;
      setStatusMsg({ type: 'error', text: msg });
      showError('كود مكرر', msg);
      return;
    }

    const normalizedMac = mac.toLowerCase();
    const isIgnoredMac = ['-', 'n/a', 'none', '00:00:00:00:00:00', '00-00-00-00-00-00'].includes(normalizedMac);
    if (!isIgnoredMac) {
      const duplicateByMac = devices.find(
        d => (d.mac_address || '').trim().toLowerCase() === normalizedMac
      );
      if (duplicateByMac) {
        const msg = `الماك أدرس (${mac}) مسجل بالفعل لجهاز آخر بكود [${duplicateByMac.tag_code || 'بدون كود'}] (سيريال: ${duplicateByMac.serial_number || 'غير محدد'}).`;
        setStatusMsg({ type: 'error', text: msg });
        showError('ماك أدرس مكرر', msg);
        return;
      }
    }

    setLoading(true);
    setStatusMsg(null);
    showLoading('جاري حفظ الجهاز على خادم قاعدة البيانات المركزي...');
    try {
      const deviceToSave: DeviceRecord = {
        ...(formData as DeviceRecord),
        serial_number: serial,
        mac_address: mac,
        ip_address: ip,
        tag_code: finalTagCode,
      };

      const savedDevice = await window.api.addDevice(deviceToSave);

      // Optional: open an initial fault ticket right away if device arrived broken
      let faultCreated = false;
      if (openFaultTicket && initialFaultDesc.trim()) {
        const newFault: FaultRecord = {
          device_id: savedDevice.id,
          tag_code: savedDevice.tag_code || finalTagCode,
          serial_number: savedDevice.serial_number || serial,
          department: savedDevice.department || dept,
          floor: savedDevice.floor,
          device_type: savedDevice.device_type || 'PC',
          fault_description: initialFaultDesc.trim(),
          destination: initialFaultDest,
          external_vendor: initialFaultDest === 'external_repair' ? initialExternalVendor.trim() : undefined,
          exit_permit_no: initialFaultDest === 'external_repair' && initialExitPermitNo.trim() ? initialExitPermitNo.trim() : undefined,
          recorded_by: currentUser?.name || technicianName || currentUser?.username || 'الفني',
          recorded_by_username: currentUser?.username || 'system',
          status: getDefaultStatusForDestination(initialFaultDest),
          received_at: new Date().toISOString(),
        };
        await window.api.addFault(newFault);
        faultCreated = true;
      }
      
      if (shouldPrint) {
        const tempCanvas = document.createElement('canvas');
        renderLabelToCanvas(tempCanvas, savedDevice, headerTitle, technicianName);
        const zpl = canvasToZPL(tempCanvas, copies);

        const printRes = await window.api.printZplDirect(zpl);
        if (!printRes.success) {
          setStatusMsg({ type: 'error', text: `تم الحفظ ولكن فشلت الطباعة: ${printRes.message}` });
          showError('فشلت الطباعة', printRes.message);
          setLoading(false);
          hideLoading();
          return;
        }

        // Print Handover / Receipt Sticker alongside first-time device registration
        if (printHandoverReceipt) {
          const receiptCanvas = document.createElement('canvas');
          renderHandoverReceiptLabelToCanvas(
            receiptCanvas,
            {
              tag_code: savedDevice.tag_code,
              serial_number: savedDevice.serial_number,
              device_type: savedDevice.device_type,
              department: savedDevice.department,
              floor: savedDevice.floor,
              received_at: savedDevice.date_out || new Date().toISOString().slice(0, 10),
              fault_description: faultCreated ? initialFaultDesc.trim() : undefined,
              technician_name: technicianName,
            },
            technicianName
          );
          const receiptZpl = canvasToZPL(receiptCanvas, 1);
          const receiptPrintRes = await window.api.printZplDirect(receiptZpl);
          if (!receiptPrintRes.success) {
            setStatusMsg({ type: 'error', text: `تم الحفظ وطباعة ملصق الجهاز ولكن فشل طباعة إيصال الاستلام: ${receiptPrintRes.message}` });
            showError('فشل طباعة إيصال الاستلام', receiptPrintRes.message);
            setLoading(false);
            hideLoading();
            return;
          }
        }
      }

      const faultSuffix = faultCreated ? ' + فتح كارت عطل' : '';
      const successText = shouldPrint 
        ? `تم حفظ الجهاز${faultSuffix} وطباعة الباركود [${finalTagCode}] (${copies} ${copies === 1 ? 'ملصق' : 'ملصقات'})${printHandoverReceipt ? ' + ملصق إيصال الاستلام' : ''} بنجاح!` 
        : `تم حفظ الجهاز${faultSuffix} بالكود الموحد [${finalTagCode}] بنجاح!`;

      setStatusMsg({ 
        type: 'success', 
        text: successText
      });
      showSuccess(shouldPrint ? 'تم الحفظ والطباعة' : 'تم الحفظ بالسيرفر', successText);

      const nextSeq = getNextDeviceSeq([...devices, savedDevice], formData.location_code || '01', Number(formData.floor) || 1);
      const nextTag = generateTagCode(formData.location_code || '01', Number(formData.floor) || 1, nextSeq);

      setFormData({
        device_type: formData.device_type,
        location_code: formData.location_code,
        department: formData.department,
        floor: Number(formData.floor) || 1,
        device_seq: nextSeq,
        tag_code: nextTag,
        office_location: formData.office_location,
        serial_number: '',
        os_version: formData.os_version,
        ram: formData.ram || '',
        hard_disk: formData.hard_disk || '',
        ip_address: '',
        mac_address: '',
        notes: '',
        date_out: new Date().toISOString().slice(0, 10),
      });

      setOpenFaultTicket(false);
      setInitialFaultDesc('');
      setInitialFaultDest('internal');
      setInitialExternalVendor('');
      setInitialExitPermitNo('');

      onSaved();
      setTimeout(() => serialInputRef.current?.focus(), 200);
    } catch (err: any) {
      const rawMsg = err?.message || 'حدث خطأ أثناء حفظ الجهاز على السيرفر';
      const errorMsg = rawMsg.replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/i, '');
      setStatusMsg({ type: 'error', text: errorMsg });
      showError('فشل حفظ الجهاز بالسيرفر', errorMsg);
    } finally {
      setLoading(false);
      hideLoading();
    }
  };

  const currentLocation = getLocationByCode(formData.location_code || '01') || LOCATIONS_LIST[0];
  const availableFloors = Array.from({ length: currentLocation.floorsCount }, (_, i) => i + 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Form Section */}
      <div className="lg:col-span-7 bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="w-2.5 h-6 bg-emerald-500 rounded-full inline-block"></span>
            تسجيل وتكويد جهاز بالباركود
          </h2>

          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImportFile}
              accept=".txt,.json"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-slate-700/80 hover:bg-slate-700 text-cyan-300 border border-slate-600 px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm hover:border-cyan-500/50"
              title="استيراد ملف مواصفات من فلاشة أو تقرير مستخرج (.txt أو .json)"
            >
              <FileUp size={14} />
              <span>استيراد مواصفات من ملف / فلاشة 📂</span>
            </button>
          </div>
        </div>

        {/* 1. Barcode Highlight Card Component */}
        <TagCodeCard
          tagCode={formData.tag_code}
          locationCode={formData.location_code}
          department={formData.department}
          floor={formData.floor}
          deviceSeq={formData.device_seq}
        />

        {statusMsg && (
          <div className={`p-4 rounded-xl mb-6 flex items-center gap-3 text-sm ${
            statusMsg.type === 'success' 
              ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400' 
              : 'bg-red-500/10 border border-red-500/30 text-red-400'
          }`}>
            {statusMsg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* 2. Location & Floor Picker Component */}
          <LocationFloorPicker
            locationCode={formData.location_code || '01'}
            floor={Number(formData.floor) || 1}
            deviceSeq={Number(formData.device_seq) || 1}
            availableFloors={availableFloors}
            onLocationChange={handleLocationChange}
            onFloorChange={handleFloorChange}
          />

          {/* 3. Device Type & Serial Input Component */}
          <DeviceIdentityRow
            deviceType={formData.device_type || 'PC'}
            serialNumber={formData.serial_number || ''}
            deviceTypes={DEVICE_TYPES}
            scannedFeedback={scannedFeedback}
            serialInputRef={serialInputRef}
            onDeviceTypeChange={type => setFormData(prev => ({ ...prev, device_type: type }))}
            onSerialChange={handleSerialChange}
            onSerialKeyDown={handleSerialKeyDown}
          />

          {/* 4. Hardware Specs Component (RAM & HDD) */}
          <HardwareSpecsRow
            ram={formData.ram || ''}
            hardDisk={formData.hard_disk || ''}
            onRamChange={val => setFormData(prev => ({ ...prev, ram: val }))}
            onHardDiskChange={val => setFormData(prev => ({ ...prev, hard_disk: val }))}
          />

          {/* 5. Network & System Specs Component */}
          <NetworkSpecsRow
            osVersion={formData.os_version || ''}
            dateOut={formData.date_out || ''}
            ipAddress={formData.ip_address || ''}
            macAddress={formData.mac_address || ''}
            onOsVersionChange={val => setFormData(prev => ({ ...prev, os_version: val }))}
            onDateOutChange={val => setFormData(prev => ({ ...prev, date_out: val }))}
            onIpAddressChange={val => setFormData(prev => ({ ...prev, ip_address: val }))}
            onMacAddressChange={handleMacChange}
          />

          {/* Optional: Open Fault Ticket immediately on first-time registration */}
          <div className={`rounded-xl border transition-colors ${
            openFaultTicket
              ? 'bg-rose-500/10 border-rose-500/40 p-4 space-y-3'
              : 'bg-slate-900/60 border-slate-700/80 px-4 py-2.5'
          }`}>
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={openFaultTicket}
                onChange={e => setOpenFaultTicket(e.target.checked)}
                className="w-4 h-4 rounded accent-rose-500 cursor-pointer"
              />
              <Wrench size={14} className={openFaultTicket ? 'text-rose-400' : 'text-slate-400'} />
              <span className={`text-xs font-semibold ${openFaultTicket ? 'text-rose-200' : 'text-slate-300'}`}>
                فتح <span className={openFaultTicket ? 'text-rose-400 font-bold' : 'text-white font-bold'}>كارت عطل للجهاز فوراً</span> (في حالة استلامه عطلان لأول مرة)
              </span>
            </label>

            {openFaultTicket && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-300">مسار الصيانة:</span>
                  {[
                    { value: 'internal' as MaintenanceDestination, label: 'النظم' },
                    { value: 'hospital_workshop' as MaintenanceDestination, label: 'ورشة النظم' },
                    { value: 'external_repair' as MaintenanceDestination, label: 'صيانة خارجية' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setInitialFaultDest(opt.value)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                        initialFaultDest === opt.value
                          ? 'bg-rose-600 text-white border-rose-500 shadow'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {initialFaultDest === 'external_repair' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      placeholder="اسم المركز / التوكيل الخارجي *"
                      value={initialExternalVendor}
                      onChange={e => setInitialExternalVendor(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                    />
                    <input
                      type="text"
                      placeholder="رقم إذن الخروج (اختياري)"
                      value={initialExitPermitNo}
                      onChange={e => setInitialExitPermitNo(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-rose-500"
                    />
                  </div>
                )}

                <textarea
                  rows={2}
                  placeholder="اكتب وصف العطل (مثال: لا يعمل باور / مشكلة ويندوز / تغيير هارد)..."
                  value={initialFaultDesc}
                  onChange={e => setInitialFaultDesc(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>
            )}
          </div>

          {/* Handover Receipt Option (First-Time Device Registration) */}
          <label className="flex items-center gap-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5 cursor-pointer hover:bg-amber-500/15 transition-colors select-none">
            <input
              type="checkbox"
              checked={printHandoverReceipt}
              onChange={e => setPrintHandoverReceipt(e.target.checked)}
              className="w-4 h-4 rounded accent-amber-500 cursor-pointer"
            />
            <span className="text-xs font-semibold text-amber-200">
              طباعة <span className="text-amber-400 font-bold">ملصق إيصال استلام الجهاز</span> مع ملصق الباركود (عند الإضافة لأول مرة)
            </span>
          </label>

          {/* 6. Form Action Buttons Component */}
          <FormActionButtons
            copies={copies}
            loading={loading}
            onCopiesChange={setCopies}
            onSubmit={handleSaveAndPrint}
          />
        </div>
      </div>

      {/* Label Live Preview Section */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <div className="sticky top-24 w-full flex flex-col items-center">
          <LabelPreview
            device={formData}
            headerTitle={headerTitle}
            technicianName={technicianName}
            showReceiptPreview={true}
          />
        </div>
      </div>
    </div>
  );
};
