// node-thermal-printer wrapper with two backends:
// 1. USB / Windows printer driver (via the Windows print spooler).
// 2. Network printer (raw TCP 9100).
//
// We dynamically require node-thermal-printer because it is a native-ish
// dep marked external in our esbuild bundle.

import type { PrinterChoice } from './config'
import type { BridgeOrderEvent } from './ticket'
import { renderTicket } from './ticket'
import { log } from './log'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TPrinter = any
// eslint-disable-next-line @typescript-eslint/no-var-requires
const ntp = require('node-thermal-printer')
const ThermalPrinter = ntp.printer
const PrinterTypes = ntp.types

function buildInterface(choice: PrinterChoice): string {
  if (!choice) throw new Error('no_printer_configured')
  if (choice.kind === 'usb') return `printer:${choice.target}`
  return `tcp://${choice.host}:${choice.port}`
}

export async function printEvent(ev: BridgeOrderEvent, choice: PrinterChoice, settings: {
  paper_width_mm: 58 | 80
  beep: boolean
  cut: boolean
  cash_drawer: boolean
}): Promise<void> {
  const iface = buildInterface(choice)
  const isXprinter = choice?.kind === 'lan'
  const printer: TPrinter = new ThermalPrinter({
    type: isXprinter ? PrinterTypes.EPSON : PrinterTypes.EPSON,
    interface: iface,
    characterSet: 'PC852_LATIN2',
    width: settings.paper_width_mm === 58 ? 32 : 48,
    options: { timeout: 10_000 },
  })

  const ok = await printer.isPrinterConnected()
  if (!ok) {
    log('warn', `printer offline: ${iface}`)
    throw new Error('printer_offline')
  }

  renderTicket(printer, ev, settings)

  if (settings.beep) {
    try { printer.beep(3, 6) } catch { /* ignore */ }
  }
  if (settings.cash_drawer) {
    try { printer.openCashDrawer() } catch { /* ignore */ }
  }
  if (settings.cut) {
    try { printer.cut() } catch { /* ignore */ }
  }

  await printer.execute()
  log('info', `printed ${ev.kind} #${ev.order_number}`)
}

export async function isConnected(choice: PrinterChoice): Promise<boolean> {
  try {
    if (!choice) return false
    const iface = buildInterface(choice)
    const printer: TPrinter = new ThermalPrinter({
      type: PrinterTypes.EPSON,
      interface: iface,
      width: 48,
      options: { timeout: 5_000 },
    })
    return await printer.isPrinterConnected()
  } catch {
    return false
  }
}

export async function listWindowsPrinters(): Promise<string[]> {
  if (process.platform !== 'win32') return []
  try {
    // Use PowerShell rather than wmic (wmic is removed on recent Windows builds)
    const { execSync } = await import('node:child_process')
    const out = execSync('powershell -NoProfile -Command "Get-Printer | Select-Object -ExpandProperty Name"', {
      encoding: 'utf8',
      timeout: 5_000,
    })
    return out
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
  } catch {
    return []
  }
}
