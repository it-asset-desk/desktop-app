import { DeviceRecord, UserAccount, FaultRecord } from '../types';
import { getSettings } from './db';
import { CENTRAL_SERVER_CONFIG } from '../config';
import { logServerEvent } from './serverLogger';

export function getBaseUrl(): string {
  const settings = getSettings();
  if (settings.serverUrl && settings.serverUrl.trim()) {
    let url = settings.serverUrl.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'http://' + url;
    }
    if (url.endsWith('/')) url = url.slice(0, -1);
    return url;
  }
  // Default to pre-configured central server IP
  return CENTRAL_SERVER_CONFIG.DEFAULT_SERVER_URL;
}

export async function testConnection(rawUrl: string): Promise<{ success: boolean; message: string; stats?: any }> {
  let url = rawUrl.trim();
  if (!url) {
    const msg = 'يرجى كتابة عنوان السيرفر أولاً (مثال: http://128.16.7.75:5000)';
    logServerEvent('WARN', '/api/health', url, msg);
    return { success: false, message: msg };
  }

  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'http://' + url;
  }
  if (url.endsWith('/')) url = url.slice(0, -1);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${url}/api/health`, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      const msg = `استجاب خادم قاعدة البيانات برمز خطأ HTTP ${res.status}`;
      logServerEvent('ERROR', '/api/health', url, msg, { status: res.status });
      return { success: false, message: msg };
    }

    const data = await res.json();
    logServerEvent('INFO', '/api/health', url, 'تم فحص الاتصال بالسيرفر المركزي بنجاح');
    return {
      success: true,
      message: 'تم الاتصال بالسيرفر المركزي بنجاح! 🟢',
      stats: data.stats,
    };
  } catch (err: any) {
    const errorMsg = err.message || 'مهلة الاتصال انتهت (Timeout)';
    const msg = `تعذر الاتصال بالسيرفر (${errorMsg}). تأكد من تشغيل السيرفر وعنوان الـ IP.`;
    logServerEvent('ERROR', '/api/health', url, msg, err);
    return {
      success: false,
      message: msg,
    };
  }
}

// ---------------- Remote Devices (Server-Only) ---------------- //
export async function remoteGetDevices(search = ''): Promise<DeviceRecord[]> {
  const base = getBaseUrl();
  const endpoint = `/api/devices?q=${encodeURIComponent(search)}`;
  try {
    const res = await fetch(`${base}${endpoint}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      const msg = `فشل جلب الأجهزة من السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errText);
      throw new Error(msg);
    }
    return await res.json();
  } catch (e: any) {
    const errorMsg = `تعذر الاتصال بقاعدة بيانات السيرفر المركزي (${base}). لا يمكن تحميل الأجهزة بدون اتصال بالسيرفر.`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'فشل الاتصال'}]`);
  }
}

export async function remoteAddDevice(device: DeviceRecord): Promise<DeviceRecord> {
  const base = getBaseUrl();
  const endpoint = '/api/devices';
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(device),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل حفظ الجهاز على السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return await res.json();
  } catch (e: any) {
    const errorMsg = `فشل حفظ الجهاز: لا يوجد اتصال بخادم قاعدة البيانات المركزي (${base}). يرجى التحقق من الشبكة وإعادة المحاولة.`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteUpdateDevice(device: DeviceRecord): Promise<boolean> {
  const base = getBaseUrl();
  if (!device.id) {
    throw new Error('رقم الجهاز التعريفي (ID) مفقود');
  }
  const endpoint = `/api/devices/${device.id}`;
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(device),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل تحديث بيانات الجهاز على السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return true;
  } catch (e: any) {
    const errorMsg = `فشل تحديث الجهاز: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteDeleteDevice(id: number): Promise<boolean> {
  const base = getBaseUrl();
  const endpoint = `/api/devices/${id}`;
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل حذف الجهاز من السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return true;
  } catch (e: any) {
    const errorMsg = `فشل حذف الجهاز: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

// ---------------- Remote Faults (Server-Only) ---------------- //
export async function remoteGetFaults(): Promise<FaultRecord[]> {
  const base = getBaseUrl();
  const endpoint = '/api/faults';
  try {
    const res = await fetch(`${base}${endpoint}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      const msg = `فشل جلب تذاكر الصيانة من السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg);
      throw new Error(msg);
    }
    return await res.json();
  } catch (e: any) {
    const errorMsg = `تعذر الاتصال بقاعدة بيانات السيرفر المركزي (${base}) لتحميل تذاكر الصيانة.`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteAddFault(fault: FaultRecord): Promise<FaultRecord> {
  const base = getBaseUrl();
  const endpoint = '/api/faults';
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fault),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل تسجيل تذكرة الصيانة على السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return await res.json();
  } catch (e: any) {
    const errorMsg = `فشل تسجيل عطل الصيانة: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteUpdateFault(fault: FaultRecord): Promise<boolean> {
  const base = getBaseUrl();
  if (!fault.id) {
    throw new Error('رقم تذكرة الصيانة (ID) مفقود');
  }
  const endpoint = `/api/faults/${fault.id}`;
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fault),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل تحديث تذكرة الصيانة على السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return true;
  } catch (e: any) {
    const errorMsg = `فشل تحديث تذكرة الصيانة: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteDeleteFault(id: number): Promise<boolean> {
  const base = getBaseUrl();
  const endpoint = `/api/faults/${id}`;
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل حذف تذكرة الصيانة من السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return true;
  } catch (e: any) {
    const errorMsg = `فشل حذف تذكرة الصيانة: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

// ---------------- Remote Users (Server-Only) ---------------- //
export async function remoteLogin(username: string, password: string): Promise<UserAccount | null> {
  const base = getBaseUrl();
  const endpoint = '/api/users/login';
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
      signal: AbortSignal.timeout(5000),
    });
    if (res.status === 401) {
      // Invalid credentials
      logServerEvent('WARN', endpoint, base, `محاولة تسجيل دخول فاشلة للمستخدم "${username}" (بيانات خاطئة)`);
      return null;
    }
    if (!res.ok) {
      const msg = `خطأ أثناء تسجيل الدخول من السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg);
      throw new Error(msg);
    }
    const user = await res.json();
    logServerEvent('INFO', endpoint, base, `تسجيل دخول ناجح للمستخدم "${username}" (${user.role})`);
    return user;
  } catch (e: any) {
    const errorMsg = `تعذر الاتصال بخادم تسجيل الدخول المركزي (${base}). لا يمكن الدخول بدون خادم.`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'فشل الاتصال'}]`);
  }
}

export async function remoteGetUsers(): Promise<UserAccount[]> {
  const base = getBaseUrl();
  const endpoint = '/api/users';
  try {
    const res = await fetch(`${base}${endpoint}`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      const msg = `فشل تحميل قائمة المستخدمين من السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg);
      throw new Error(msg);
    }
    return await res.json();
  } catch (e: any) {
    const errorMsg = `تعذر الاتصال بالسيرفر المركزي (${base}) لجلب المستخدمين.`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteAddUser(user: { username: string; password: string; name: string; role: 'admin' | 'user' }): Promise<UserAccount> {
  const base = getBaseUrl();
  const endpoint = '/api/users';
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل إنشاء المستخدم على السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return await res.json();
  } catch (e: any) {
    const errorMsg = `فشل إضافة المستخدم: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteUpdateUser(updated: { id: number; name?: string; password?: string; role?: 'admin' | 'user' }): Promise<boolean> {
  const base = getBaseUrl();
  const endpoint = `/api/users/${updated.id}`;
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل تحديث بيانات المستخدم على السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return true;
  } catch (e: any) {
    const errorMsg = `فشل تعديل المستخدم: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}

export async function remoteDeleteUser(id: number): Promise<boolean> {
  const base = getBaseUrl();
  const endpoint = `/api/users/${id}`;
  try {
    const res = await fetch(`${base}${endpoint}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg = errData.error || `فشل حذف المستخدم من السيرفر (HTTP ${res.status})`;
      logServerEvent('ERROR', endpoint, base, msg, errData);
      throw new Error(msg);
    }
    return true;
  } catch (e: any) {
    const errorMsg = `فشل حذف المستخدم: تعذر الاتصال بالسيرفر المركزي (${base}).`;
    logServerEvent('ERROR', endpoint, base, errorMsg, e);
    throw new Error(`${errorMsg} [${e.message || 'انقطع الاتصال'}]`);
  }
}
