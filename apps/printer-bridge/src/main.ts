// ScanEat Printer Bridge — Windows tray app entry point.
//
// Boots:
// - tray icon + menu (Pair / Choose Printer / Test / Logs / Quit)
// - loopback HTTP config server on 127.0.0.1:38271
// - SSE client connected to /api/print-bridge/stream
// - 60s heartbeat with rolling log tail
//
// When an SSE order/cancel/addendum/reprint event arrives, we render the
// ESC/POS ticket via node-thermal-printer, ACK the server, and update the
// printed_orders ring buffer.

import { exec } from 'node:child_process'
import { loadConfig, saveConfig, BridgeConfig, alreadyPrinted, rememberPrint, ensureDirs } from './config'
import { startSSE, httpPostJson, httpGetJson, SSEEvent } from './sse-client'
import { printEvent } from './printer'
import { startUIServer, LOOPBACK_PORT } from './ui-server'
import { log, tail, pruneOldLogs } from './log'
import type { BridgeOrderEvent } from './ticket'
import * as os from 'node:os'

const APP_VERSION = '1.0.0'

let cfg: BridgeConfig = loadConfig()
let sseClient: ReturnType<typeof startSSE> | null = null

function setConfig(mut: (c: BridgeConfig) => void) {
  mut(cfg)
  saveConfig(cfg)
}

function openBrowser(url: string) {
  if (process.platform === 'win32') exec(`start "" "${url}"`)
  else if (process.platform === 'darwin') exec(`open "${url}"`)
  else exec(`xdg-open "${url}"`)
}

async function handleEvent(ev: SSEEvent) {
  if (!ev.event || (ev.event !== 'order' && ev.event !== 'addendum' && ev.event !== 'cancel' && ev.event !== 'reprint' && ev.event !== 'test')) return
  if (!cfg.token) return
  let payload: BridgeOrderEvent
  try {
    payload = JSON.parse(ev.data) as BridgeOrderEvent
  } catch {
    log('error', 'failed to parse SSE payload')
    return
  }

  // Idempotency
  if (ev.event !== 'reprint' && ev.event !== 'test' && alreadyPrinted(cfg, payload.order_id, ev.event)) {
    log('info', `dedup: skipping ${ev.event} ${payload.order_id}`)
    // Still ACK so server stops thinking we missed it
    await ack(payload.order_id, ev.event, 'ok')
    return
  }

  if (!cfg.printer) {
    log('warn', `no printer configured; cannot print ${ev.event} #${payload.order_number}`)
    return
  }

  try {
    await printEvent(payload, cfg.printer, cfg.settings)
    if (ev.event !== 'reprint' && ev.event !== 'test') {
      rememberPrint(cfg, payload.order_id, ev.event)
      setConfig(() => {
        cfg.lastEventId = ev.id ?? cfg.lastEventId
      })
    }
    await ack(payload.order_id, ev.event, 'ok')
  } catch (e) {
    log('error', `print failed: ${(e as Error).message}`)
    await ack(payload.order_id, ev.event, 'failed')
    // Do not mark as printed — next reconnect's replay will re-emit
  }
}

async function ack(orderId: string, eventKind: string, result: 'ok' | 'failed') {
  if (!cfg.token) return
  await httpPostJson(`${cfg.apiBase}/api/print-bridge/ack`, cfg.token, {
    order_id: orderId,
    event_kind: eventKind,
    printed_at: new Date().toISOString(),
    result,
  })
}

function startSSEConnection() {
  if (sseClient) { sseClient.close(); sseClient = null }
  if (!cfg.token) {
    log('info', 'no token — waiting for pairing')
    return
  }
  log('info', `connecting SSE to ${cfg.apiBase}`)
  sseClient = startSSE(
    `${cfg.apiBase}/api/print-bridge/stream`,
    cfg.token,
    cfg.lastEventId,
    (ev) => handleEvent(ev).catch((e) => log('error', `event handler: ${(e as Error).message}`)),
    () => {
      log('info', 'SSE connected')
      // Belt-and-suspenders fetch of missed orders
      void fetchMissed()
    },
    (reason) => {
      log('warn', `SSE closed: ${reason}`)
      if (reason === 'unauthorized') {
        // Token revoked — clear and wait for re-pair
        setConfig(() => { cfg.token = null; cfg.bridgeId = null })
      }
    },
  )
}

async function fetchMissed() {
  if (!cfg.token) return
  const since = cfg.lastEventId
  const r = await httpGetJson<{ events: BridgeOrderEvent[] }>(
    `${cfg.apiBase}/api/print-bridge/missed${since ? `?since=${since}` : ''}`,
    cfg.token,
  )
  if (r.status === 200 && r.body?.events) {
    for (const ev of r.body.events) {
      const fakeFrame: SSEEvent = { id: ev.order_id, event: ev.kind, data: JSON.stringify(ev) }
      await handleEvent(fakeFrame)
    }
  }
}

async function heartbeat() {
  if (!cfg.token) return
  await httpPostJson(`${cfg.apiBase}/api/print-bridge/heartbeat`, cfg.token, {
    app_version: APP_VERSION,
    recent_logs: tail(30),
  })
}

async function tryTray() {
  // systray2 ships a sidecar binary that isn't reliable on Win7. We use it
  // best-effort; if it fails we run as a console window which is still
  // usable.
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Systray = require('systray2').default
    const ICON_BASE64 = '' // empty — falls back to a default icon
    const tray = new Systray({
      menu: {
        icon: ICON_BASE64,
        title: 'ScanEat',
        tooltip: 'ScanEat Printer Bridge',
        items: [
          { title: 'Ouvrir le panneau de configuration', tooltip: 'Open config UI', checked: false, enabled: true },
          { title: 'Test d\'impression', tooltip: 'Test print', checked: false, enabled: true },
          { title: 'Voir les logs', tooltip: 'Open logs folder', checked: false, enabled: true },
          Systray.separator,
          { title: 'Quitter', tooltip: 'Quit', checked: false, enabled: true },
        ],
      },
      copyDir: true,
    })
    tray.onClick((action: { seq_id: number }) => {
      if (action.seq_id === 0) openBrowser(`http://127.0.0.1:${LOOPBACK_PORT}/`)
      else if (action.seq_id === 1) {
        // local test print via UI server endpoint
        httpPostJson(`http://127.0.0.1:${LOOPBACK_PORT}/api/test-print`, null, {}).then((r) => {
          log('info', `tray test print: ${r.status}`)
        })
      }
      else if (action.seq_id === 2) {
        if (process.platform === 'win32') exec(`explorer "${os.homedir()}\\AppData\\Roaming\\ScanEatBridge\\logs"`)
      }
      else if (action.seq_id === 4) {
        tray.kill()
        process.exit(0)
      }
    })
  } catch (e) {
    log('warn', `tray init failed: ${(e as Error).message} — running headless`)
  }
}

async function main() {
  ensureDirs()
  pruneOldLogs()
  log('info', `ScanEat Bridge v${APP_VERSION} starting`)

  startUIServer({
    getConfig: () => cfg,
    setConfig,
    reconnect: () => startSSEConnection(),
  })
  log('info', `config UI on http://127.0.0.1:${LOOPBACK_PORT}/`)

  await tryTray()

  // Open the config UI automatically on the first run.
  if (!cfg.token) openBrowser(`http://127.0.0.1:${LOOPBACK_PORT}/`)

  startSSEConnection()

  // Heartbeat every 60s
  setInterval(() => { heartbeat().catch(() => {}) }, 60_000)
  // Daily log prune
  setInterval(() => { pruneOldLogs() }, 24 * 3_600_000)
}

main().catch((e) => {
  log('error', `fatal: ${(e as Error).stack ?? (e as Error).message}`)
  process.exit(1)
})
