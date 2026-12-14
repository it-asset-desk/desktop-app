import { DeviceRecord, AppSettings, PrintResult, UserAccount, FaultRecord } from './types';

export interface ServerLogEntry {
  id: string;
  timestamp: string;
  level: 'ERROR' | 'WARN' | 'INFO';
  endpoint: string;
  targetUrl: string;
  message: string;
  details?: string;
}

declare global {
  interface Window {
    api: {
      getDevices: () => Promise<DeviceRecord[]>;
      addDevice: (device: DeviceRecord) => Promise<DeviceRecord>;
      updateDevice: (device: DeviceRecord) => Promise<boolean>;
      deleteDevice: (id: number) => Promise<boolean>;
      getSettings: () => Promise<AppSettings>;
      saveSettings: (settings: AppSettings) => Promise<boolean>;
      getPrinters: () => Promise<Array<{ name: string; isDefault: boolean }>>;
      printLabel: (device: DeviceRecord, copies?: number) => Promise<PrintResult>;
      printZplDirect: (zpl: string) => Promise<PrintResult>;
      printTest: (copies?: number) => Promise<PrintResult>;

      // Users & Auth
      login: (credentials: { username: string; password: string }) => Promise<UserAccount | null>;
      getUsers: () => Promise<UserAccount[]>;
      addUser: (user: { username: string; password: string; name: string; role: 'admin' | 'user' }) => Promise<UserAccount>;
      updateUser: (updated: { id: number; name?: string; password?: string; role?: 'admin' | 'user' }) => Promise<boolean>;
      deleteUser: (id: number) => Promise<boolean>;

      // Faults / Maintenance Tickets
      getFaults: () => Promise<FaultRecord[]>;
      addFault: (fault: FaultRecord) => Promise<FaultRecord>;
      updateFault: (fault: FaultRecord) => Promise<boolean>;
      deleteFault: (id: number) => Promise<boolean>;

      // Central LAN Server & Diagnostics
      testServerConnection: (url: string) => Promise<{ success: boolean; message: string; stats?: any }>;
      getServerStatus: () => Promise<{ connected: boolean; url: string; stats?: any; message: string }>;
      getServerLogs: () => Promise<ServerLogEntry[]>;
      clearServerLogs: () => Promise<boolean>;
      getLogFilePath: () => Promise<string>;
    };
  }
}

export {};
