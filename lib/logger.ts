import fs from 'fs';
import path from 'path';

const logFile = path.join(process.cwd(), '.logs', 'server.log');

function ensureDir() {
  const dir = path.dirname(logFile);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function log(message: string, data?: any) {
  try {
    ensureDir();
    const line = `[${new Date().toISOString()}] ${message}${data !== undefined ? ' ' + JSON.stringify(data) : ''}`;
    fs.appendFileSync(logFile, line + '\n');
  } catch {}
}

export function getLogFilePath() {
  return logFile;
}
