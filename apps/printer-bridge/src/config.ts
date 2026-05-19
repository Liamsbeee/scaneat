import * as fs from 'node:fs'
import * as path from 'node:path'
import * as os from 'node:os'

export type PrinterChoice =
  | { kind: 'usb'; target: string }
  | { kind: 'lan'; host: string; port: number }
  | null

export type BridgeConfig = {
  apiBase: string
  token: string | null
  bridgeId: string | null
  restaurantId: string | null
  restaurant: { name: string; currency: string; default_locale: string } | null
  settings: {
    paper_width_mm: 58 | 80
    locale: 'fr' | 'ar-MA' | 'en'
    show_logo: boolean
    show_table: boolean
    beep: boolean
    cut: boolean
    cash_drawer: boolean
    font_size: 'normal' | 'large'
    character_set: string
  }
  printer: PrinterChoice
  lastEventId: string | null
  printedOrders: Array<{ order_id: string; event_kind: string; ts: string }>
}

const APP_DIR = path.join(os.homedir(), 'AppData', 'Roaming', 'ScanEatBridge')
const CONFIG_PATH = path.join(APP_DIR, 'config.json')
export const LOG_DIR = path.join(APP_DIR, 'logs')

function defaults(): BridgeConfig {
  return {
    apiBase: process.env.SCANEAT_API_BASE || 'https://scaneat-pi.vercel.app',
    token: null,
    bridgeId: null,
    restaurantId: null,
    restaurant: null,
    settings: {
      paper_width_mm: 80,
      locale: 'fr',
      show_logo: true,
      show_table: true,
      beep: true,
      cut: true,
      cash_drawer: false,
      font_size: 'normal',
      character_set: 'WPC1252',
    },
    printer: null,
    lastEventId: null,
    printedOrders: [],
  }
}

export function ensureDirs() {
  if (!fs.existsSync(APP_DIR)) fs.mkdirSync(APP_DIR, { recursive: true })
  if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true })
}

export function loadConfig(): BridgeConfig {
  ensureDirs()
  if (!fs.existsSync(CONFIG_PATH)) {
    const d = defaults()
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(d, null, 2), 'utf8')
    return d
  }
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8')
    const parsed = JSON.parse(raw) as Partial<BridgeConfig>
    return { ...defaults(), ...parsed, settings: { ...defaults().settings, ...(parsed.settings ?? {}) } }
  } catch {
    return defaults()
  }
}

let saveTimer: NodeJS.Timeout | null = null
export function saveConfig(cfg: BridgeConfig) {
  ensureDirs()
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8')
  }, 200)
}

export function configPath() {
  return CONFIG_PATH
}

export function rememberPrint(cfg: BridgeConfig, orderId: string, eventKind: string) {
  cfg.printedOrders.push({ order_id: orderId, event_kind: eventKind, ts: new Date().toISOString() })
  if (cfg.printedOrders.length > 200) {
    cfg.printedOrders = cfg.printedOrders.slice(-200)
  }
}

export function alreadyPrinted(cfg: BridgeConfig, orderId: string, eventKind: string): boolean {
  return cfg.printedOrders.some((p) => p.order_id === orderId && p.event_kind === eventKind)
}
