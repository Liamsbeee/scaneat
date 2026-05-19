import * as fs from 'node:fs'
import * as path from 'node:path'
import { LOG_DIR, ensureDirs } from './config'

export type LogLevel = 'info' | 'warn' | 'error'
export type LogEntry = { ts: string; level: LogLevel; msg: string }

const buffer: LogEntry[] = []
const TAIL_LIMIT = 50

function currentFile(): string {
  const date = new Date().toISOString().slice(0, 10)
  return path.join(LOG_DIR, `${date}.log`)
}

export function log(level: LogLevel, msg: string) {
  ensureDirs()
  const entry: LogEntry = { ts: new Date().toISOString(), level, msg }
  buffer.push(entry)
  if (buffer.length > TAIL_LIMIT) buffer.splice(0, buffer.length - TAIL_LIMIT)
  const line = `[${entry.ts}] [${level.toUpperCase()}] ${msg}\n`
  try {
    fs.appendFileSync(currentFile(), line, 'utf8')
  } catch { /* ignore */ }
  if (level === 'error') process.stderr.write(line)
  else process.stdout.write(line)
}

export function tail(n = TAIL_LIMIT): LogEntry[] {
  return buffer.slice(-n)
}

export function pruneOldLogs(keepDays = 14) {
  try {
    const now = Date.now()
    const files = fs.readdirSync(LOG_DIR)
    for (const f of files) {
      const p = path.join(LOG_DIR, f)
      const stat = fs.statSync(p)
      if ((now - stat.mtimeMs) / 86_400_000 > keepDays) fs.unlinkSync(p)
    }
  } catch { /* ignore */ }
}
