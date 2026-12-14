import fs from 'fs';
import path from 'path';
import { app } from 'electron';

export interface ServerLogEntry {
  id: string;
  timestamp: string;
  level: 'ERROR' | 'WARN' | 'INFO';
  endpoint: string;
  targetUrl: string;
  message: string;
  details?: string;
}

const MAX_MEMORY_LOGS = 100;
const memoryLogs: ServerLogEntry[] = [];
let logFilePath = '';

export function initServerLogger(customPath?: string) {
  try {
    const baseDir = customPath || (app ? app.getPath('userData') : process.cwd());
    const logDir = path.join(baseDir, 'logs');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    logFilePath = path.join(logDir, 'server_connection.log');

    // Read existing logs if file exists (tail latest 100 lines)
    if (fs.existsSync(logFilePath)) {
      const content = fs.readFileSync(logFilePath, 'utf-8');
      const lines = content.split('\n').filter(l => l.trim().length > 0);
      const recentLines = lines.slice(-MAX_MEMORY_LOGS);
      for (const line of recentLines) {
        try {
          const parsed = JSON.parse(line);
          memoryLogs.push(parsed);
        } catch {
          // Plain text line fallback
          memoryLogs.push({
            id: Math.random().toString(36).substring(2, 9),
            timestamp: new Date().toISOString(),
            level: 'INFO',
            endpoint: 'system',
            targetUrl: '',
            message: line,
          });
        }
      }
    }
  } catch (err) {
    console.error('[ServerLogger] Failed to init logger:', err);
  }
}

export function logServerEvent(
  level: 'ERROR' | 'WARN' | 'INFO',
  endpoint: string,
  targetUrl: string,
  message: string,
  rawError?: any
): ServerLogEntry {
  const now = new Date();
  const timestamp = now.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  let detailsStr = '';
  if (rawError) {
    if (typeof rawError === 'string') {
      detailsStr = rawError;
    } else if (rawError instanceof Error) {
      detailsStr = `${rawError.name}: ${rawError.message}`;
      if (rawError.stack) {
        detailsStr += `\n${rawError.stack.split('\n').slice(0, 3).join('\n')}`;
      }
    } else {
      try {
        detailsStr = JSON.stringify(rawError);
      } catch {
        detailsStr = String(rawError);
      }
    }
  }

  const entry: ServerLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp,
    level,
    endpoint,
    targetUrl,
    message,
    details: detailsStr || undefined,
  };

  // Add to in-memory buffer
  memoryLogs.unshift(entry);
  if (memoryLogs.length > MAX_MEMORY_LOGS) {
    memoryLogs.pop();
  }

  // Append to persistent log file
  if (logFilePath) {
    try {
      const jsonLine = JSON.stringify(entry) + '\n';
      fs.appendFileSync(logFilePath, jsonLine, 'utf-8');
    } catch (writeErr) {
      console.error('[ServerLogger] Failed to write log to file:', writeErr);
    }
  }

  // Also output to console
  const logPrefix = `[ServerConnection ${level}] [${endpoint}]`;
  if (level === 'ERROR') {
    console.error(logPrefix, message, targetUrl, detailsStr);
  } else if (level === 'WARN') {
    console.warn(logPrefix, message, targetUrl);
  } else {
    console.log(logPrefix, message, targetUrl);
  }

  return entry;
}

export function getServerLogs(): ServerLogEntry[] {
  return [...memoryLogs];
}

export function clearServerLogs(): boolean {
  memoryLogs.length = 0;
  if (logFilePath && fs.existsSync(logFilePath)) {
    try {
      fs.writeFileSync(logFilePath, '', 'utf-8');
      return true;
    } catch (err) {
      console.error('[ServerLogger] Failed to clear log file:', err);
      return false;
    }
  }
  return true;
}

export function getLogFilePath(): string {
  return logFilePath;
}
