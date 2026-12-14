export interface DeviceRecord {
  id?: number;
  device_type: string;        // PC, Laptop, Printer, Network, Other
  serial_number: string;
  tag_code?: string;          // الكود الموحد غير القابل للتكرار (مثال: 01-4-001)
  location_code?: string;     // كود المكان (01 إلى 27)
  floor?: number | string;    // رقم الدور
  device_seq?: number | string; // رقم الجهاز في هذا الدور (001، 002...)
  department: string;         // القسم أو المكان
  office_location?: string;   // (اختياري / ملغي)
  username?: string;          // (legacy fallback)
  os_version: string;         // OS / Model
  ram?: string;               // حجم / عدد الرامات (مثال: 8 GB, 16 GB, 32 GB)
  hard_disk?: string;         // سعة ونوع الهارد (مثال: 512 GB SSD, 1 TB HDD)
  ip_address: string;
  mac_address: string;
  notes?: string;
  date_out: string;           // YYYY-MM-DD
  created_at?: string;
}

export type MaintenanceDestination = 'internal' | 'hospital_workshop' | 'external_repair';

export type FaultStatus = 
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'out_for_repair'
  | 'returned_repaired'
  | 'returned_unrepaired';

export interface FaultRecord {
  id?: number;
  device_id?: number | null;
  tag_code: string;            // كود الباركود (مثال: 01-4-001)
  serial_number: string;       // السيريال الأصلي
  device_type: string;         // نوع الجهاز
  department: string;          // المكان / المستشفى
  floor?: number | string;     // الدور
  fault_description: string;   // تفاصيل ووصف العطل
  recorded_by: string;         // اسم اليوزر / الفني الذي سجل العطل
  recorded_by_username: string;// username
  status: FaultStatus;         // حالة كارت العطل
  destination?: MaintenanceDestination; // 'internal' | 'hospital_workshop' | 'external_repair'
  external_vendor?: string;    // اسم جهة الصيانة الخارجية (شركة / مركز / توكيل)
  exit_permit_no?: string;     // رقم إذن الخروج / السند
  received_at: string;         // تاريخ وتوقيت استلام العطل
  repaired_at?: string;        // تاريخ وتوقيت انتهاء الصيانة
  repair_notes?: string;       // ملاحظات الإصلاح
  created_at?: string;
}

export interface UserAccount {
  id: number;
  username: string;
  password?: string;
  name: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface PrinterInfo {
  name: string;
  isDefault: boolean;
}

export interface AppSettings {
  printerName: string;
  darkness: number;           // 0 - 30 (ZPL ~SD)
  speed: number;              // 2 - 4 inch/sec
  headerTitle: string;        // Text at top of sticker
  technicianName: string;
  serverUrl?: string;         // عنوان السيرفر المركزي (مثال: http://172.16.16.20:5000)
}

export interface PrintResult {
  success: boolean;
  message?: string;
}

