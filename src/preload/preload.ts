import { contextBridge, ipcRenderer } from 'electron';
import { DeviceRecord, AppSettings, PrintResult } from '../types';

export interface ServerLogEntry {
  id: string;
  timestamp: string;
  level: 'ERROR' | 'WARN' | 'INFO';
  endpoint: string;
  targetUrl: string;
  message: string;
  details?: string;
}

contextBridge.exposeInMainWorld('api', {
  getDevices: (): Promise<DeviceRecord[]> => ipcRenderer.invoke('get-devices'),
  addDevice: (device: DeviceRecord): Promise<DeviceRecord> => ipcRenderer.invoke('add-device', device),
  updateDevice: (device: DeviceRecord): Promise<boolean> => ipcRenderer.invoke('update-device', device),
  deleteDevice: (id: number): Promise<boolean> => ipcRenderer.invoke('delete-device', id),

  getSettings: (): Promise<AppSettings> => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: AppSettings): Promise<boolean> => ipcRenderer.invoke('save-settings', settings),

  getPrinters: (): Promise<Array<{ name: string; isDefault: boolean }>> => ipcRenderer.invoke('get-printers'),
  printLabel: (device: DeviceRecord, copies?: number): Promise<PrintResult> => ipcRenderer.invoke('print-label', device, copies),
  printZplDirect: (zpl: string): Promise<PrintResult> => ipcRenderer.invoke('print-zpl-direct', zpl),
  printTest: (copies?: number): Promise<PrintResult> => ipcRenderer.invoke('print-test', copies),

  // Users & Auth
  login: (credentials: { username: string; password: string }) => ipcRenderer.invoke('login', credentials),
  getUsers: () => ipcRenderer.invoke('get-users'),
  addUser: (user: { username: string; password: string; name: string; role: 'admin' | 'user' }) => ipcRenderer.invoke('add-user', user),
  updateUser: (updated: { id: number; name?: string; password?: string; role?: 'admin' | 'user' }) => ipcRenderer.invoke('update-user', updated),
  deleteUser: (id: number) => ipcRenderer.invoke('delete-user', id),

  // Faults / Maintenance Tickets
  getFaults: () => ipcRenderer.invoke('get-faults'),
  addFault: (fault: any) => ipcRenderer.invoke('add-fault', fault),
  updateFault: (fault: any) => ipcRenderer.invoke('update-fault', fault),
  deleteFault: (id: number) => ipcRenderer.invoke('delete-fault', id),

  // Central LAN Server & Diagnostics
  testServerConnection: (url: string) => ipcRenderer.invoke('test-server-connection', url),
  getServerStatus: () => ipcRenderer.invoke('get-server-status'),
  getServerLogs: () => ipcRenderer.invoke('get-server-logs'),
  clearServerLogs: () => ipcRenderer.invoke('clear-server-logs'),
  getLogFilePath: () => ipcRenderer.invoke('get-log-file-path'),
});
