import { DeviceRecord } from '../../types';

export interface LocationInfo {
  code: string;       // "01", "02", ... "27"
  name: string;       // اسم المكان (مثال: مبني القيادة)
  floorsCount: number;// عدد الأدوار المتاحة (مثال: 4)
}

export const LOCATIONS_LIST: LocationInfo[] = [
  { code: '01', name: 'مبني القيادة', floorsCount: 4 },
  { code: '02', name: 'مست الكلي', floorsCount: 5 },
  { code: '03', name: 'مست الجراحة', floorsCount: 8 },
  { code: '04', name: 'مست الباطنة', floorsCount: 4 },
  { code: '05', name: 'مست القلب والصدر', floorsCount: 4 },
  { code: '06', name: 'مست القلب', floorsCount: 6 },
  { code: '07', name: 'مست الاستقبال', floorsCount: 4 },
  { code: '08', name: 'مست الاسنان', floorsCount: 4 },
  { code: '09', name: 'مبني الخدمات', floorsCount: 3 },
  { code: '10', name: 'العيادات', floorsCount: 3 },
  { code: '11', name: 'الاشعة الداخلي', floorsCount: 1 },
  { code: '12', name: 'المعمل الداخلي', floorsCount: 1 },
  { code: '13', name: 'التعينات', floorsCount: 1 },
  { code: '14', name: 'الاشارة', floorsCount: 1 },
  { code: '15', name: 'الاشغال', floorsCount: 1 },
  { code: '16', name: 'الورشة', floorsCount: 1 },
  { code: '17', name: 'الحملة', floorsCount: 1 },
  { code: '18', name: 'السرية', floorsCount: 1 },
  { code: '19', name: 'مست الرمد', floorsCount: 6 },
  { code: '20', name: 'الجراش', floorsCount: 1 },
  { code: '21', name: 'مست الصدر', floorsCount: 4 },
  { code: '22', name: 'الهايبر بارك', floorsCount: 1 },
  { code: '23', name: 'المتحف', floorsCount: 1 },
  { code: '24', name: 'قاعة اللواء هارون', floorsCount: 1 },
  { code: '25', name: 'سكن التمريض', floorsCount: 1 },
  { code: '26', name: 'شئون مرضي', floorsCount: 1 },
  { code: '27', name: 'شئون عامليين', floorsCount: 1 },
];

/**
 * دمج الأجزاء الثلاثة لتوليد كود الباركود الموحد:
 * 1- رقم المكان (رقمين: 01 إلى 27)
 * 2- رقم الدور (1 إلى 8)
 * 3- رقم الجهاز التسلسلي (3 خانات: 001، 002...)
 * مثال الناتج: 01-4-001
 */
export function generateTagCode(locationCode: string, floor: number | string, seq: number | string): string {
  const loc = String(locationCode || '01').padStart(2, '0');
  const fl = String(floor || '1');
  const sq = String(seq || '1').padStart(3, '0');
  return `${loc}-${fl}-${sq}`;
}

/**
 * استخراج أجزاء الكود الموحد
 */
export function parseTagCode(code: string): { locationCode: string; floor: number; seq: number } | null {
  if (!code) return null;
  const match = code.trim().match(/^(\d{2})-(\d+)-(\d+)$/);
  if (!match) return null;
  return {
    locationCode: match[1],
    floor: parseInt(match[2], 10),
    seq: parseInt(match[3], 10),
  };
}

/**
 * حساب رقم الجهاز التسلسلي التالي غير المتكرر بناء على المكان والدور
 */
export function getNextDeviceSeq(devices: DeviceRecord[], locationCode: string, floor: number | string): number {
  const loc = String(locationCode || '01').padStart(2, '0');
  const fl = String(floor || '1');

  let maxSeq = 0;
  for (const d of devices) {
    if (d.tag_code) {
      const parsed = parseTagCode(d.tag_code);
      if (parsed && parsed.locationCode === loc && String(parsed.floor) === fl) {
        if (parsed.seq > maxSeq) {
          maxSeq = parsed.seq;
        }
      }
    }
    // Also check explicit fields if saved
    if (d.location_code && String(d.location_code).padStart(2, '0') === loc && String(d.floor || '1') === fl) {
      const seqNum = Number(d.device_seq) || 0;
      if (seqNum > maxSeq) {
        maxSeq = seqNum;
      }
    }
  }
  return maxSeq + 1;
}

/**
 * العثور على المكان من كوده
 */
export function getLocationByCode(code: string): LocationInfo | undefined {
  const cleanCode = String(code).padStart(2, '0');
  return LOCATIONS_LIST.find(loc => loc.code === cleanCode);
}

/**
 * العثور على المكان من اسمه
 */
export function getLocationByName(name: string): LocationInfo | undefined {
  if (!name) return undefined;
  const trimmed = name.trim();
  return LOCATIONS_LIST.find(loc => 
    loc.name === trimmed || 
    trimmed.includes(loc.name) || 
    loc.name.includes(trimmed)
  );
}

/**
 * استخراج بيانات المكان والدور بدقة لأي جهاز
 */
export function getDeviceLocationInfo(device: Partial<DeviceRecord>): {
  locationCode: string;
  locationName: string;
  floor: number;
  seq: number;
} {
  // 1. Try parsing tag_code (e.g. 02-4-001)
  if (device.tag_code) {
    const parsed = parseTagCode(device.tag_code);
    if (parsed) {
      const loc = getLocationByCode(parsed.locationCode);
      return {
        locationCode: parsed.locationCode,
        locationName: loc ? loc.name : (device.department || `مكان ${parsed.locationCode}`),
        floor: parsed.floor,
        seq: parsed.seq,
      };
    }
  }

  // 2. Try explicit location_code and floor
  if (device.location_code) {
    const loc = getLocationByCode(device.location_code);
    return {
      locationCode: String(device.location_code).padStart(2, '0'),
      locationName: loc ? loc.name : (device.department || `مكان ${device.location_code}`),
      floor: Number(device.floor) || 1,
      seq: Number(device.device_seq) || 1,
    };
  }

  // 3. Try department name matching
  if (device.department) {
    const loc = getLocationByName(device.department);
    if (loc) {
      return {
        locationCode: loc.code,
        locationName: loc.name,
        floor: Number(device.floor) || 1,
        seq: Number(device.device_seq) || 1,
      };
    }
  }

  return {
    locationCode: '00',
    locationName: device.department || 'غير محدد',
    floor: Number(device.floor) || 1,
    seq: Number(device.device_seq) || 1,
  };
}

