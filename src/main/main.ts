import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';
import { 
  initDatabase, 
  getSettings, 
  saveSettings
} from './db';
import {
  initServerLogger,
  getServerLogs,
  clearServerLogs,
  getLogFilePath,
  logServerEvent
} from './serverLogger';
import {
  testConnection,
  remoteGetDevices,
  remoteAddDevice,
  remoteUpdateDevice,
  remoteDeleteDevice,
  remoteGetFaults,
  remoteAddFault,
  remoteUpdateFault,
  remoteDeleteFault,
  remoteLogin,
  remoteGetUsers,
  remoteAddUser,
  remoteUpdateUser,
  remoteDeleteUser
} from './serverClient';
import { CENTRAL_SERVER_CONFIG } from '../config';
import { generateZPL } from './zpl';
import { printZPLRaw } from './printer';
import { DeviceRecord, AppSettings, FaultRecord } from '../types';

let mainWindow: BrowserWindow | null = null;

async function createWindow() {
  let iconPath = process.env.VITE_DEV_SERVER_URL
    ? path.join(__dirname, '../../public/icon.ico')
    : path.join(__dirname, '../dist/icon.ico');
  if (!fs.existsSync(iconPath)) {
    iconPath = process.env.VITE_DEV_SERVER_URL
      ? path.join(__dirname, '../../public/icon.png')
      : path.join(__dirname, '../dist/icon.png');
  }

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 980,
    minHeight: 650,
    backgroundColor: '#0f172a',
    title: 'إدارة وملصقات صيانة الأجهزة',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    autoHideMenuBar: true,
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    await mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(async () => {
  // Initialize Local Settings and Persistent Server Connection Logger
  const userDataPath = app.getPath('userData');
  await initDatabase(userDataPath);
  initServerLogger(userDataPath);

  // Setup IPC Handlers - STRICT SERVER-ONLY MODE (No local database fallback for devices/faults/users)
  ipcMain.handle('get-devices', async () => {
    return await remoteGetDevices();
  });

  ipcMain.handle('add-device', async (_, device: DeviceRecord) => {
    return await remoteAddDevice(device);
  });

  ipcMain.handle('update-device', async (_, device: DeviceRecord) => {
    return await remoteUpdateDevice(device);
  });

  ipcMain.handle('delete-device', async (_, id: number) => {
    return await remoteDeleteDevice(id);
  });

  // Client-side Settings (Printer calibrations, server URL)
  ipcMain.handle('get-settings', () => getSettings());
  ipcMain.handle('save-settings', (_, settings: AppSettings) => saveSettings(settings));

  // Central LAN Server connection test & status
  ipcMain.handle('test-server-connection', async (_, url: string) => {
    return await testConnection(url);
  });

  ipcMain.handle('get-server-status', async () => {
    const settings = getSettings();
    const url = settings.serverUrl || CENTRAL_SERVER_CONFIG.DEFAULT_SERVER_URL;
    const test = await testConnection(url);
    return {
      connected: test.success,
      url,
      stats: test.stats,
      message: test.message,
    };
  });

  // Diagnostic Logs IPC Handlers
  ipcMain.handle('get-server-logs', () => {
    return getServerLogs();
  });

  ipcMain.handle('clear-server-logs', () => {
    return clearServerLogs();
  });

  ipcMain.handle('get-log-file-path', () => {
    return getLogFilePath();
  });

  // User Accounts & Authentication IPC (Server-Only)
  ipcMain.handle('login', async (_, credentials: { username: string; password: string }) => {
    return await remoteLogin(credentials.username, credentials.password);
  });

  ipcMain.handle('get-users', async () => {
    return await remoteGetUsers();
  });

  ipcMain.handle('add-user', async (_, user: { username: string; password: string; name: string; role: 'admin' | 'user' }) => {
    return await remoteAddUser(user);
  });

  ipcMain.handle('update-user', async (_, updated: { id: number; name?: string; password?: string; role?: 'admin' | 'user' }) => {
    return await remoteUpdateUser(updated);
  });

  ipcMain.handle('delete-user', async (_, id: number) => {
    return await remoteDeleteUser(id);
  });

  // Faults / Maintenance Tickets IPC (Server-Only)
  ipcMain.handle('get-faults', async () => {
    return await remoteGetFaults();
  });

  ipcMain.handle('add-fault', async (_, fault: FaultRecord) => {
    return await remoteAddFault(fault);
  });

  ipcMain.handle('update-fault', async (_, fault: FaultRecord) => {
    return await remoteUpdateFault(fault);
  });

  ipcMain.handle('delete-fault', async (_, id: number) => {
    return await remoteDeleteFault(id);
  });

  // Printing
  ipcMain.handle('get-printers', async () => {
    if (!mainWindow) return [];
    return await mainWindow.webContents.getPrintersAsync();
  });

  ipcMain.handle('print-label', async (_, device: DeviceRecord, copies?: number) => {
    const settings = getSettings();
    const zpl = await generateZPL(device, settings, copies || 1);
    return await printZPLRaw(settings.printerName, zpl);
  });

  ipcMain.handle('print-zpl-direct', async (_, zpl: string) => {
    const settings = getSettings();
    return await printZPLRaw(settings.printerName, zpl);
  });

  ipcMain.handle('print-test', async (_, copies?: number) => {
    const settings = getSettings();
    const testDevice: DeviceRecord = {
      device_type: 'PC TEST',
      serial_number: '36J161900156',
      tag_code: '01-4-001',
      department: 'مبني القيادة',
      floor: 4,
      office_location: 'مكتب 1',
      username: 'Test User',
      os_version: 'Win 11 Pro',
      ip_address: '192.168.1.100',
      mac_address: '00:1A:2B:3C:4D:5E',
      date_out: new Date().toISOString().slice(0, 10),
    };
    const zpl = await generateZPL(testDevice, settings, copies || 1);
    return await printZPLRaw(settings.printerName, zpl);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
