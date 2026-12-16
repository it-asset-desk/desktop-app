import { execFile } from 'child_process';
import util from 'util';
import path from 'path';
import fs from 'fs';
import { DeviceRecord, AppSettings } from '../types';

const execFileAsync = util.promisify(execFile);

/**
 * Check if string contains Arabic characters
 */
export function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

/**
 * Render Arabic text to monochrome ZPL Graphic (~DG and ^XG)
 */
async function renderArabicGraphic(options: {
  text: string;
  graphicName: string;
  width: number;
  height: number;
  posX: number;
  posY: number;
  fontSize?: number;
  align?: 'Center' | 'Right' | 'Left';
}): Promise<string> {
  if (process.platform !== 'win32') {
    return '';
  }

  const candidatePaths = [
    path.join(process.resourcesPath || '', 'scripts', 'render-arabic-zpl.ps1'),
    path.resolve(__dirname, '../scripts/render-arabic-zpl.ps1'),
    path.join(process.cwd(), 'scripts', 'render-arabic-zpl.ps1')
  ];
  const finalScriptPath = candidatePaths.find(p => fs.existsSync(p)) || candidatePaths[0];

  const textB64 = Buffer.from(options.text, 'utf-8').toString('base64');

  try {
    const { stdout } = await execFileAsync('powershell.exe', [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      finalScriptPath,
      '-TextB64',
      textB64,
      '-GraphicName',
      options.graphicName,
      '-Width',
      String(options.width),
      '-Height',
      String(options.height),
      '-PosX',
      String(options.posX),
      '-PosY',
      String(options.posY),
      '-FontSize',
      String(options.fontSize || 17),
      '-Align',
      options.align || 'Center'
    ]);
    return stdout.trim();
  } catch (err) {
    console.error('Failed to render Arabic ZPL graphic:', err);
    return '';
  }
}

/**
 * Generate native ZPL-II commands for Zebra LP 2824 Plus
 * Label Size: 50mm x 28mm (Direct Thermal, 203 DPI)
 * Supports crisp Arabic Headers and Technician Names automatically!
 */
export async function generateZPL(device: DeviceRecord, settings?: Partial<AppSettings>, copies = 1): Promise<string> {
  const darkness = settings?.darkness ?? 22;
  const headerRaw = (settings?.headerTitle || 'DEVICE SERVICE TAG').trim();
  const techRaw = (settings?.technicianName || '').trim();
  const printCopies = Math.max(1, Math.min(copies || 1, 999));

  // Clean strings for ZPL
  const clean = (val?: string) => (val || '').replace(/[\^\~\\\[\]]/g, '').trim();

  const type = clean(device.device_type) || 'PC';
  const serial = clean(device.serial_number) || 'N/A';
  const user = clean(device.username) || 'N/A';
  const os = clean(device.os_version) || 'N/A';
  const ip = clean(device.ip_address) || 'DHCP';
  const mac = clean(device.mac_address) || 'N/A';
  const dateOut = clean(device.date_out) || new Date().toISOString().slice(0, 10);

  // 1. Header Section
  let headerSection = '';
  if (hasArabic(headerRaw)) {
    headerSection = await renderArabicGraphic({
      text: headerRaw,
      graphicName: 'HEADER',
      width: 352,
      height: 24,
      posX: 24,
      posY: 18,
      fontSize: 18,
      align: 'Center'
    });
  } else {
    headerSection = `^FO24,18^A0N,22,20^FD${headerRaw.toUpperCase()}^FS`;
  }

  // 2. Technician Section (Footer)
  let techSection = '';
  if (techRaw) {
    if (hasArabic(techRaw)) {
      // Render Arabic Technician name (e.g. "وليد") cleanly as a graphic
      techSection = await renderArabicGraphic({
        text: `فني: ${techRaw}`,
        graphicName: 'TECH',
        width: 150,
        height: 20,
        posX: 224,
        posY: 174,
        fontSize: 14,
        align: 'Center'
      });
    } else {
      techSection = `^FO220,178^A0N,18,16^FDTECH: ${clean(techRaw).toUpperCase()}^FS`;
    }
  }

  return `
^XA
^PW400
^LL224
~SD${darkness}
^LH0,0

^FO16,10^GB368,204,2^FS

${headerSection}

^FO24,44^GB352,2,2^FS

^FO24,52^A0N,18,17^FDS/N:^FS
^FO68,52^A0N,18,17^FD${serial}^FS
^FO220,52^A0N,18,17^FDTYP:^FS
^FO265,52^A0N,18,17^FD${type}^FS

^FO24,78^A0N,18,17^FDUSR:^FS
^FO68,78^A0N,18,17^FD${user}^FS
^FO220,78^A0N,18,17^FDOS:^FS
^FO255,78^A0N,18,17^FD${os}^FS

^FO24,106^GB352,1,1^FS

^FO24,114^A0N,19,18^FDIP :^FS
^FO68,114^A0N,19,18^FD${ip}^FS

^FO24,140^A0N,19,18^FDMAC:^FS
^FO68,140^A0N,19,18^FD${mac}^FS

^FO24,168^GB352,1,1^FS

^FO24,178^A0N,18,16^FDOUT: ${dateOut}^FS
${techSection}

^PQ${printCopies},0,1,Y
^XZ
`.trim();
}
