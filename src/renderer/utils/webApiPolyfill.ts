import { DeviceRecord, AppSettings, PrintResult, UserAccount, FaultRecord } from '../../types';

export function setupWebApiPolyfill(): void {
  if (typeof window === 'undefined' || window.api) {
    return;
  }

  console.log('[WebApiPolyfill] Initializing Web REST API bridge...');

  const getBaseUrl = (): string => {
    try {
      const saved = localStorage.getItem('backend_url');
      if (saved) return saved;
    } catch {}
    // Default to the current origin if served from backend, or http://localhost:5000
    if (window.location.port === '5000' || window.location.port === '3000') {
      return '';
    }
    return 'http://localhost:5000';
  };

  const request = async (path: string, options: RequestInit = {}): Promise<any> => {
    const base = getBaseUrl();
    const url = `${base}${path}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      let errMsg = `Server error ${res.status}`;
      try {
        const body = await res.json();
        if (body.error) errMsg = body.error;
      } catch {}
      throw new Error(errMsg);
    }
    return await res.json();
  };

  window.api = {
    // Devices
    getDevices: async (): Promise<DeviceRecord[]> => {
      return await request('/api/devices');
    },
    addDevice: async (device: DeviceRecord): Promise<DeviceRecord> => {
      return await request('/api/devices', {
        method: 'POST',
        body: JSON.stringify(device),
      });
    },
    updateDevice: async (device: DeviceRecord): Promise<boolean> => {
      if (!device.id) return false;
      await request(`/api/devices/${device.id}`, {
        method: 'PUT',
        body: JSON.stringify(device),
      });
      return true;
    },
    deleteDevice: async (id: number): Promise<boolean> => {
      await request(`/api/devices/${id}`, { method: 'DELETE' });
      return true;
    },

    // Settings
    getSettings: async (): Promise<AppSettings> => {
      return await request('/api/settings');
    },
    saveSettings: async (settings: AppSettings): Promise<boolean> => {
      await request('/api/settings', {
        method: 'POST',
        body: JSON.stringify(settings),
      });
      return true;
    },

    // Printers & Printing (In Web Browser)
    getPrinters: async (): Promise<Array<{ name: string; isDefault: boolean }>> => {
      return [
        { name: 'طابعة الويب (عبر المتصفح)', isDefault: true },
      ];
    },
    printLabel: async (_device: DeviceRecord, _copies?: number): Promise<PrintResult> => {
      window.print();
      return { success: true, message: 'تم فتح نافذة الطباعة بالمتصفح' };
    },
    printZplDirect: async (_zpl: string): Promise<PrintResult> => {
      return { success: false, message: 'الطباعة المباشرة بأوامر ZPL تتطلب تشغيل البرنامج من تطبيق سطح المكتب (Electron)' };
    },
    printTest: async (_copies?: number): Promise<PrintResult> => {
      return { success: true, message: 'طابعة تجريبية (Web Mode)' };
    },

    // Users & Auth
    login: async (credentials: { username: string; password: string }): Promise<UserAccount | null> => {
      return await request('/api/users/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      });
    },
    getUsers: async (): Promise<UserAccount[]> => {
      return await request('/api/users');
    },
    addUser: async (user: { username: string; password: string; name: string; role: 'admin' | 'user' }): Promise<UserAccount> => {
      return await request('/api/users', {
        method: 'POST',
        body: JSON.stringify(user),
      });
    },
    updateUser: async (updated: { id: number; name?: string; password?: string; role?: 'admin' | 'user' }): Promise<boolean> => {
      await request(`/api/users/${updated.id}`, {
        method: 'PUT',
        body: JSON.stringify(updated),
      });
      return true;
    },
    deleteUser: async (id: number): Promise<boolean> => {
      await request(`/api/users/${id}`, { method: 'DELETE' });
      return true;
    },

    // Faults
    getFaults: async (): Promise<FaultRecord[]> => {
      return await request('/api/faults');
    },
    addFault: async (fault: FaultRecord): Promise<FaultRecord> => {
      return await request('/api/faults', {
        method: 'POST',
        body: JSON.stringify(fault),
      });
    },
    updateFault: async (fault: FaultRecord): Promise<boolean> => {
      if (!fault.id) return false;
      await request(`/api/faults/${fault.id}`, {
        method: 'PUT',
        body: JSON.stringify(fault),
      });
      return true;
    },
    deleteFault: async (id: number): Promise<boolean> => {
      await request(`/api/faults/${id}`, { method: 'DELETE' });
      return true;
    },

    // Server
    testServerConnection: async (rawUrl: string): Promise<{ success: boolean; message: string; stats?: any }> => {
      try {
        let url = rawUrl.trim();
        if (!url) url = getBaseUrl();
        if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'http://' + url;
        if (url.endsWith('/')) url = url.slice(0, -1);
        const res = await fetch(`${url}/api/health`);
        const data = await res.json();
        return { success: true, message: 'متصل بالسيرفر بنجاح 🟢', stats: data.stats };
      } catch (err: any) {
        return { success: false, message: `تعذر الاتصال بالسيرفر: ${err.message}` };
      }
    },
    getServerStatus: async (): Promise<{ connected: boolean; url: string; stats?: any; message: string }> => {
      const url = getBaseUrl();
      try {
        const res = await fetch(`${url}/api/health`);
        const data = await res.json();
        return { connected: true, url, stats: data.stats, message: 'متصل بالسيرفر' };
      } catch {
        return { connected: false, url, message: 'غير متصل' };
      }
    },
    getServerLogs: async () => [],
    clearServerLogs: async () => true,
    getLogFilePath: async () => 'browser-mode',
  };
}

