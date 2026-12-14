import fs from 'fs';
import path from 'path';
import { DeviceRecord, AppSettings, UserAccount, FaultRecord } from '../types';

interface DatabaseData {
  devices: DeviceRecord[];
  settings: AppSettings;
  users: UserAccount[];
  faults: FaultRecord[];
}

let dbFilePath = '';
let dbData: DatabaseData = {
  devices: [],
  settings: {
    printerName: '',
    darkness: 22,
    speed: 3,
    headerTitle: 'DEVICE SERVICE TAG',
    technicianName: '',
  },
  users: [],
  faults: []
};

export async function initDatabase(storagePath: string) {
  if (!fs.existsSync(storagePath)) {
    fs.mkdirSync(storagePath, { recursive: true });
  }
  dbFilePath = path.join(storagePath, 'service_tags.json');

  if (fs.existsSync(dbFilePath)) {
    try {
      const content = fs.readFileSync(dbFilePath, 'utf-8');
      const parsed = JSON.parse(content);
      dbData = {
        devices: parsed.devices || [],
        settings: parsed.settings || dbData.settings,
        users: parsed.users || [],
        faults: parsed.faults || [],
      };
    } catch {
      saveDatabase();
    }
  } else {
    saveDatabase();
  }

  // Ensure default admin user exists if users list is empty
  if (!dbData.users || dbData.users.length === 0) {
    dbData.users = [
      {
        id: 1,
        username: 'admin',
        password: '123',
        name: 'مدير المنظومة',
        role: 'admin',
        createdAt: new Date().toISOString(),
      }
    ];
    saveDatabase();
  }
}

function saveDatabase() {
  if (!dbFilePath) return;
  fs.writeFileSync(dbFilePath, JSON.stringify(dbData, null, 2), 'utf-8');
}

export function getAllDevices(): DeviceRecord[] {
  return [...dbData.devices].reverse();
}

export function addDevice(device: DeviceRecord): DeviceRecord {
  const newId = dbData.devices.length > 0 ? Math.max(...dbData.devices.map(d => d.id || 0)) + 1 : 1;
  const newRecord: DeviceRecord = {
    ...device,
    id: newId,
    created_at: new Date().toISOString(),
  };
  dbData.devices.push(newRecord);
  saveDatabase();
  return newRecord;
}

export function updateDevice(device: DeviceRecord): boolean {
  const index = dbData.devices.findIndex(d => d.id === device.id);
  if (index === -1) return false;
  dbData.devices[index] = { ...device };
  saveDatabase();
  return true;
}

export function deleteDevice(id: number): boolean {
  const prevLen = dbData.devices.length;
  dbData.devices = dbData.devices.filter(d => d.id !== id);
  if (dbData.devices.length !== prevLen) {
    saveDatabase();
    return true;
  }
  return false;
}

export function getSettings(): AppSettings {
  return { ...dbData.settings };
}

export function saveSettings(settings: AppSettings): boolean {
  dbData.settings = { ...settings };
  saveDatabase();
  return true;
}

// ----------------- User Management ----------------- //

export function getUsers(): UserAccount[] {
  return (dbData.users || []).map(u => ({
    id: u.id,
    username: u.username,
    name: u.name,
    role: u.role,
    createdAt: u.createdAt,
    // password omitted for safety when listing
  }));
}

export function authenticate(username: string, password: string): UserAccount | null {
  const user = (dbData.users || []).find(
    u => u.username.trim().toLowerCase() === username.trim().toLowerCase() && u.password === password
  );
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function addUser(user: { username: string; password: string; name: string; role: 'admin' | 'user' }): UserAccount {
  const exists = (dbData.users || []).some(u => u.username.toLowerCase() === user.username.trim().toLowerCase());
  if (exists) {
    throw new Error('اسم المستخدم موجود بالفعل، يرجى اختيار اسم آخر.');
  }

  const newId = (dbData.users || []).length > 0 ? Math.max(...dbData.users.map(u => u.id)) + 1 : 1;
  const newUser: UserAccount = {
    id: newId,
    username: user.username.trim().toLowerCase(),
    password: user.password,
    name: user.name.trim(),
    role: user.role,
    createdAt: new Date().toISOString(),
  };

  dbData.users.push(newUser);
  saveDatabase();

  return {
    id: newUser.id,
    username: newUser.username,
    name: newUser.name,
    role: newUser.role,
    createdAt: newUser.createdAt,
  };
}

export function updateUser(updated: { id: number; name?: string; password?: string; role?: 'admin' | 'user' }): boolean {
  const index = (dbData.users || []).findIndex(u => u.id === updated.id);
  if (index === -1) return false;

  const user = dbData.users[index];
  if (updated.name) user.name = updated.name.trim();
  if (updated.password) user.password = updated.password;
  if (updated.role) user.role = updated.role;

  saveDatabase();
  return true;
}

export function deleteUser(id: number): boolean {
  // Ensure we don't delete the last admin
  const admins = (dbData.users || []).filter(u => u.role === 'admin');
  const target = (dbData.users || []).find(u => u.id === id);
  if (target?.role === 'admin' && admins.length <= 1) {
    throw new Error('لا يمكن حذف آخر مدير في النظام.');
  }

  const prevLen = dbData.users.length;
  dbData.users = dbData.users.filter(u => u.id !== id);
  if (dbData.users.length !== prevLen) {
    saveDatabase();
    return true;
  }
  return false;
}

// ----------------- Faults / Maintenance Tickets Management ----------------- //

export function getAllFaults(): FaultRecord[] {
  return [...(dbData.faults || [])].reverse();
}

export function addFault(fault: FaultRecord): FaultRecord {
  const newId = (dbData.faults || []).length > 0 ? Math.max(...dbData.faults.map(f => f.id || 0)) + 1 : 1;
  const newFault: FaultRecord = {
    ...fault,
    id: newId,
    created_at: new Date().toISOString(),
  };

  if (!dbData.faults) dbData.faults = [];
  dbData.faults.push(newFault);

  // If this device exists, update its latest notes as well
  const deviceIndex = (dbData.devices || []).findIndex(d => 
    (d.tag_code && d.tag_code === fault.tag_code) || 
    (d.serial_number && d.serial_number === fault.serial_number)
  );
  if (deviceIndex !== -1) {
    dbData.devices[deviceIndex].notes = `عطل: ${fault.fault_description} (سجله: ${fault.recorded_by})`;
  }

  saveDatabase();
  return newFault;
}

export function updateFault(updated: FaultRecord): boolean {
  if (!dbData.faults) return false;
  const index = dbData.faults.findIndex(f => f.id === updated.id);
  if (index === -1) return false;

  dbData.faults[index] = { ...updated };
  saveDatabase();
  return true;
}

export function deleteFault(id: number): boolean {
  if (!dbData.faults) return false;
  const prevLen = dbData.faults.length;
  dbData.faults = dbData.faults.filter(f => f.id !== id);
  if (dbData.faults.length !== prevLen) {
    saveDatabase();
    return true;
  }
  return false;
}



