import React, { useState, useMemo, useEffect } from 'react';
import { DeviceRecord, FaultRecord, UserAccount } from '../../types';
import { LOCATIONS_LIST, getDeviceLocationInfo, parseTagCode } from '../utils/locationsData';
import { getFaultStatusText } from '../utils/faultStatusHelper';
import * as XLSX from 'xlsx';

import { ReportTypeSelector } from './reports/ReportTypeSelector';
import { InventoryStatsSummary } from './reports/InventoryStatsSummary';
import { InventoryFiltersBar } from './reports/InventoryFiltersBar';
import { BuildingAccordionCard } from './reports/BuildingAccordionCard';
import { FaultsStatsSummary } from './reports/FaultsStatsSummary';
import { FaultsFiltersBar } from './reports/FaultsFiltersBar';
import { FaultsReportTable } from './reports/FaultsReportTable';
import { PrintableReportLayout } from './reports/PrintableReportLayout';

interface Props {
  devices: DeviceRecord[];
  currentUser?: UserAccount;
  onRefresh?: () => void;
}

export const ReportsTab: React.FC<Props> = ({ devices, currentUser, onRefresh }) => {
  const [reportType, setReportType] = useState<'inventory' | 'faults'>('inventory');
  const [faults, setFaults] = useState<FaultRecord[]>([]);
  const [loadingFaults, setLoadingFaults] = useState(false);

  // Filters for Custody / Inventory
  const [selectedBuilding, setSelectedBuilding] = useState<string>('ALL');
  const [selectedFloor, setSelectedFloor] = useState<string>('ALL');
  const [selectedDeviceType, setSelectedDeviceType] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [hideEmptyBuildings, setHideEmptyBuildings] = useState(true);
  const [collapsedBuildings, setCollapsedBuildings] = useState<Record<string, boolean>>({});

  // Filters for Faults
  const [faultBuilding, setFaultBuilding] = useState<string>('ALL');
  const [faultDestination, setFaultDestination] = useState<string>('ALL');
  const [faultStatus, setFaultStatus] = useState<string>('ALL');
  const [faultStartDate, setFaultStartDate] = useState('');
  const [faultEndDate, setFaultEndDate] = useState('');
  const [faultSearch, setFaultSearch] = useState('');

  const loadFaults = async () => {
    setLoadingFaults(true);
    try {
      const data = await window.api.getFaults();
      setFaults(data);
    } catch (err) {
      console.error('Failed to load faults for report:', err);
    } finally {
      setLoadingFaults(false);
    }
  };

  useEffect(() => {
    loadFaults();
  }, []);

  // --- CUSTODY DATA PROCESSING ---
  const processedDevices = useMemo(() => {
    return devices.map(d => {
      const locInfo = getDeviceLocationInfo(d);
      return {
        ...d,
        _locCode: locInfo.locationCode,
        _locName: locInfo.locationName,
        _floor: locInfo.floor,
        _seq: locInfo.seq,
      };
    });
  }, [devices]);

  const filteredDevices = useMemo(() => {
    return processedDevices.filter(d => {
      if (selectedBuilding !== 'ALL' && d._locCode !== selectedBuilding) return false;
      if (selectedFloor !== 'ALL' && String(d._floor) !== selectedFloor) return false;
      if (selectedDeviceType !== 'ALL' && d.device_type !== selectedDeviceType) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const match = 
          (d.tag_code && d.tag_code.toLowerCase().includes(q)) ||
          (d.serial_number && d.serial_number.toLowerCase().includes(q)) ||
          (d._locName && d._locName.toLowerCase().includes(q)) ||
          (d.os_version && d.os_version.toLowerCase().includes(q)) ||
          (d.ram && d.ram.toLowerCase().includes(q)) ||
          (d.hard_disk && d.hard_disk.toLowerCase().includes(q)) ||
          (d.ip_address && d.ip_address.toLowerCase().includes(q)) ||
          (d.mac_address && d.mac_address.toLowerCase().includes(q)) ||
          (d.notes && d.notes.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [processedDevices, selectedBuilding, selectedFloor, selectedDeviceType, searchTerm]);

  const groupedInventory = useMemo(() => {
    let buildingsToShow = LOCATIONS_LIST;
    if (selectedBuilding !== 'ALL') {
      buildingsToShow = LOCATIONS_LIST.filter(b => b.code === selectedBuilding);
    }

    return buildingsToShow.map(building => {
      const bDevices = filteredDevices.filter(d => d._locCode === building.code);
      const floorsMap: Record<number, typeof bDevices> = {};

      for (let f = 1; f <= building.floorsCount; f++) {
        floorsMap[f] = [];
      }

      bDevices.forEach(d => {
        const fl = d._floor || 1;
        if (!floorsMap[fl]) floorsMap[fl] = [];
        floorsMap[fl].push(d);
      });

      Object.keys(floorsMap).forEach(flKey => {
        floorsMap[Number(flKey)].sort((a, b) => a._seq - b._seq);
      });

      return {
        building,
        totalDevices: bDevices.length,
        floors: floorsMap,
      };
    }).filter(group => {
      if (hideEmptyBuildings && group.totalDevices === 0) return false;
      return true;
    });
  }, [filteredDevices, selectedBuilding, hideEmptyBuildings]);

  const inventoryStats = useMemo(() => {
    const total = devices.length;
    const occupiedBuildings = new Set(processedDevices.map(d => d._locCode)).size;
    const pcs = devices.filter(d => d.device_type.includes('PC') || d.device_type.includes('كمبيوتر')).length;
    const laptops = devices.filter(d => d.device_type.includes('Laptop') || d.device_type.includes('لابتوب')).length;
    const printers = devices.filter(d => d.device_type.includes('Printer') || d.device_type.includes('طابعة')).length;
    const network = devices.filter(d => d.device_type.includes('شبكة') || d.device_type.includes('Switch')).length;

    return { total, occupiedBuildings, pcs, laptops, printers, network };
  }, [devices, processedDevices]);

  // --- FAULTS DATA PROCESSING ---
  const processedFaults = useMemo(() => {
    return faults.map(f => {
      let locCode = '00';
      let locName = f.department || 'غير محدد';
      let floorNum = f.floor ? Number(f.floor) : 1;

      if (f.tag_code) {
        const parsed = parseTagCode(f.tag_code);
        if (parsed) {
          locCode = parsed.locationCode;
          floorNum = parsed.floor;
          const locObj = LOCATIONS_LIST.find(l => l.code === locCode);
          if (locObj) locName = locObj.name;
        }
      }

      if (locCode === '00' && f.department) {
        const locObj = LOCATIONS_LIST.find(l => l.name === f.department || f.department.includes(l.name));
        if (locObj) {
          locCode = locObj.code;
          locName = locObj.name;
        }
      }

      return {
        ...f,
        _locCode: locCode,
        _locName: locName,
        _floor: floorNum,
      };
    });
  }, [faults]);

  const filteredFaults = useMemo(() => {
    return processedFaults.filter(f => {
      if (faultBuilding !== 'ALL' && f._locCode !== faultBuilding) return false;
      if (faultDestination !== 'ALL') {
        const dest = f.destination || 'internal';
        if (dest !== faultDestination) return false;
      }
      if (faultStatus !== 'ALL' && f.status !== faultStatus) return false;
      const recDate = f.received_at || f.created_at;
      if (faultStartDate && recDate && recDate.slice(0, 10) < faultStartDate) return false;
      if (faultEndDate && recDate && recDate.slice(0, 10) > faultEndDate) return false;

      if (faultSearch.trim()) {
        const q = faultSearch.toLowerCase();
        const match = 
          (f.tag_code && f.tag_code.toLowerCase().includes(q)) ||
          (f.serial_number && f.serial_number.toLowerCase().includes(q)) ||
          (f.fault_description && f.fault_description.toLowerCase().includes(q)) ||
          (f.recorded_by && f.recorded_by.toLowerCase().includes(q)) ||
          (f.recorded_by_username && f.recorded_by_username.toLowerCase().includes(q)) ||
          (f.external_vendor && f.external_vendor.toLowerCase().includes(q)) ||
          (f.exit_permit_no && f.exit_permit_no.toLowerCase().includes(q)) ||
          (f._locName && f._locName.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [processedFaults, faultBuilding, faultDestination, faultStatus, faultStartDate, faultEndDate, faultSearch]);

  const faultsStats = useMemo(() => {
    return {
      total: faults.length,
      inProgress: faults.filter(f => f.status === 'in_progress' || f.status === 'out_for_repair').length,
      pending: faults.filter(f => f.status === 'pending').length,
      completed: faults.filter(f => f.status === 'completed' || f.status === 'returned_repaired').length,
    };
  }, [faults]);

  // Export functions
  const exportInventoryToExcel = () => {
    if (filteredDevices.length === 0) {
      alert('لا توجد بيانات عهد للتصدير');
      return;
    }
    const data = filteredDevices.map(d => ({
      'كود الباركود': d.tag_code,
      'كود المبنى': d._locCode,
      'اسم المبنى': d._locName,
      'الدور': `الدور ${d._floor}`,
      'نوع الجهاز': d.device_type,
      'السيريال': d.serial_number,
      'الرامات': d.ram || '',
      'الهارد': d.hard_disk || '',
      'IP': d.ip_address,
      'MAC': d.mac_address,
      'تاريخ التسجيل': d.date_out,
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    XLSX.writeFile(wb, `تقرير_عهد_الأجهزة_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportFaultsToExcel = () => {
    if (filteredFaults.length === 0) {
      alert('لا توجد بيانات أعطال للتصدير');
      return;
    }
    const data = filteredFaults.map(f => {
      const destLabel = 
        f.destination === 'hospital_workshop' ? 'ورشة النظم' :
        f.destination === 'external_repair' ? 'صيانة خارجية' : 'النظم';

      return {
        'كود الباركود': f.tag_code || '',
        'المبنى': f._locName,
        'الدور': f._floor ? `الدور ${f._floor}` : '',
        'مسار الصيانة': destLabel,
        'الجهة الخارجية': f.external_vendor || '',
        'رقم الإذن': f.exit_permit_no || '',
        'وصف العطل': f.fault_description,
        'الفني': f.recorded_by || f.recorded_by_username || '',
        'حالة وحركة الجهاز': getFaultStatusText(f.status, f.destination),
        'تاريخ الاستلام': f.received_at || f.created_at || '',
      };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Faults');
    XLSX.writeFile(wb, `تقرير_أعطال_الأجهزة_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handlePrint = () => {
    window.print();
  };

  const toggleBuildingCollapse = (code: string) => {
    setCollapsedBuildings(prev => ({
      ...prev,
      [code]: !prev[code],
    }));
  };

  return (
    <div className="space-y-6">
      {/* Printable Paper Layout for Ctrl+P / window.print() */}
      <PrintableReportLayout
        reportType={reportType}
        title={reportType === 'inventory' ? 'تقرير حصر عهد الأجهزة وتوزيعها على المباني' : 'تقرير سجل وبلاغات الأعطال والصيانة'}
        generatedAt={new Date().toLocaleString('ar-EG')}
        inventoryGroups={groupedInventory}
        faultsList={filteredFaults}
      />

      {/* Screen Interface (no-print) */}
      <div className="no-print space-y-6">
        {/* 1. Header and Report Type Selector */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <ReportTypeSelector
            reportType={reportType}
            totalDevices={devices.length}
            totalFaults={faults.length}
            onSelectType={setReportType}
          />
        </div>

        {/* 2. Content depending on selected Report Type */}
        {reportType === 'inventory' ? (
          <div className="space-y-6">
            <InventoryStatsSummary stats={inventoryStats} />
            
            <InventoryFiltersBar
              selectedBuilding={selectedBuilding}
              selectedFloor={selectedFloor}
              selectedDeviceType={selectedDeviceType}
              searchTerm={searchTerm}
              hideEmptyBuildings={hideEmptyBuildings}
              filteredCount={filteredDevices.length}
              onBuildingChange={setSelectedBuilding}
              onFloorChange={setSelectedFloor}
              onDeviceTypeChange={setSelectedDeviceType}
              onSearchChange={setSearchTerm}
              onToggleHideEmpty={() => setHideEmptyBuildings(!hideEmptyBuildings)}
              onPrintReport={handlePrint}
              onExportExcel={exportInventoryToExcel}
            />

            {/* List of Building Groups */}
            <div className="space-y-4">
              {groupedInventory.length === 0 ? (
                <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-12 text-center text-slate-500">
                  لا توجد أجهزة مطابقة لشروط التصفية الحالية
                </div>
              ) : (
                groupedInventory.map(grp => (
                  <BuildingAccordionCard
                    key={grp.building.code}
                    group={grp}
                    isCollapsed={!!collapsedBuildings[grp.building.code]}
                    onToggleCollapse={() => toggleBuildingCollapse(grp.building.code)}
                  />
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <FaultsStatsSummary stats={faultsStats} />

            <FaultsFiltersBar
              faultBuilding={faultBuilding}
              faultDestination={faultDestination}
              faultStatus={faultStatus}
              faultStartDate={faultStartDate}
              faultEndDate={faultEndDate}
              faultSearch={faultSearch}
              filteredCount={filteredFaults.length}
              onBuildingChange={setFaultBuilding}
              onDestinationChange={setFaultDestination}
              onStatusChange={setFaultStatus}
              onStartDateChange={setFaultStartDate}
              onEndDateChange={setFaultEndDate}
              onSearchChange={setFaultSearch}
              onPrintReport={handlePrint}
              onExportExcel={exportFaultsToExcel}
            />

            <FaultsReportTable faults={filteredFaults} />
          </div>
        )}
      </div>
    </div>
  );
};
