import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFile } from 'child_process';
import util from 'util';
import { PrintResult } from '../types';

const execFileAsync = util.promisify(execFile);

/**
 * Send raw ZPL string to a Zebra printer.
 * - Linux / macOS: uses CUPS `lp -d <printerName> -o raw <file>`
 * - Windows: uses the dedicated Win32 Spooler PowerShell script
 */
export async function printZPLRaw(printerName: string, zplContent: string): Promise<PrintResult> {
  if (!printerName) {
    return { success: false, message: 'لم يتم تحديد طابعة. يرجى اختيار طابعة الـ Zebra من الإعدادات.' };
  }

  const tempFile = path.join(os.tmpdir(), `zpl_${Date.now()}.txt`);

  try {
    fs.writeFileSync(tempFile, zplContent, { encoding: 'ascii' });

    if (process.platform === 'linux' || process.platform === 'darwin') {
      const { stderr } = await execFileAsync('lp', ['-d', printerName, '-o', 'raw', tempFile]);
      try {
        fs.unlinkSync(tempFile);
      } catch {}

      if (stderr && stderr.toLowerCase().includes('error')) {
        return { success: false, message: stderr.trim() };
      }
      return { success: true };
    }

    const candidatePaths = [
      path.join(process.resourcesPath || '', 'scripts', 'print-raw.ps1'),
      path.resolve(__dirname, '../scripts/print-raw.ps1'),
      path.join(process.cwd(), 'scripts', 'print-raw.ps1')
    ];
    const finalScriptPath = candidatePaths.find(p => fs.existsSync(p)) || candidatePaths[0];

    const { stdout, stderr } = await execFileAsync('powershell.exe', [
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      finalScriptPath,
      '-PrinterName',
      printerName,
      '-FilePath',
      tempFile
    ]);

    try {
      fs.unlinkSync(tempFile);
    } catch {
      // ignore
    }

    if (stdout && stdout.includes('SUCCESS')) {
      return { success: true };
    } else {
      return { success: false, message: stderr || stdout || 'تعذر إرسال البيانات للطابعة.' };
    }
  } catch (err: any) {
    try {
      if (fs.existsSync(tempFile)) fs.unlinkSync(tempFile);
    } catch {}
    return { success: false, message: err.message || 'حدث خطأ أثناء الاتصال بالطابعة.' };
  }
}
