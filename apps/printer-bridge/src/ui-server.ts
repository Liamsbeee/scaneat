// Loopback HTTP server that serves the static config UI and exposes a small
// JSON API for the UI to drive pair/printer/test actions. Bind to 127.0.0.1
// only — never accessible from the network.

import * as http from 'node:http'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { URL } from 'node:url'
import { loadConfig, saveConfig, BridgeConfig } from './config'
import { httpPostJson } from './sse-client'
import { listWindowsPrinters, isConnected, printEvent } from './printer'
import { tail } from './log'
import * as os from 'node:os'

export const LOOPBACK_PORT = 38271

export type UIDeps = {
  getConfig: () => BridgeConfig
  setConfig: (mut: (cfg: BridgeConfig) => void) => void
  reconnect: () => void
}

const APP_VERSION = '1.0.0'

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

function readAssetSync(rel: string): { body: Buffer; type: string } | null {
  // pkg-bundled assets live next to the binary in a snapshot; we also support
  // dev mode where files are on disk.
  const candidates = [
    path.join(__dirname, 'ui', rel),
    path.join(process.cwd(), 'src', 'ui', rel),
  ]
  for (const c of candidates) {
    try {
      const body = fs.readFileSync(c)
      const type = rel.endsWith('.html') ? 'text/html; charset=utf-8'
        : rel.endsWith('.css') ? 'text/css; charset=utf-8'
        : rel.endsWith('.js') ? 'application/javascript; charset=utf-8'
        : 'application/octet-stream'
      return { body, type }
    } catch { /* try next */ }
  }
  return null
}

export function startUIServer(deps: UIDeps): http.Server {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${LOOPBACK_PORT}`)
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')

    // Only allow local origins
    const host = req.headers.host ?? ''
    if (!host.startsWith('127.0.0.1') && !host.startsWith('localhost')) {
      sendJson(res, 403, { error: 'forbidden' })
      return
    }

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      const asset = readAssetSync('index.html')
      if (asset) {
        res.writeHead(200, { 'Content-Type': asset.type })
        res.end(asset.body)
        return
      }
      // Fallback inline HTML when bundled assets are missing
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(INLINE_HTML)
      return
    }

    if (req.method === 'GET' && url.pathname === '/api/state') {
      const cfg = deps.getConfig()
      const printerOk = await isConnected(cfg.printer)
      sendJson(res, 200, {
        paired: !!cfg.token,
        bridgeId: cfg.bridgeId,
        restaurant: cfg.restaurant,
        settings: cfg.settings,
        printer: cfg.printer,
        printerOk,
        apiBase: cfg.apiBase,
        version: APP_VERSION,
      })
      return
    }

    if (req.method === 'GET' && url.pathname === '/api/printers') {
      const list = await listWindowsPrinters()
      sendJson(res, 200, { printers: list })
      return
    }

    if (req.method === 'GET' && url.pathname === '/api/logs') {
      sendJson(res, 200, { logs: tail(50) })
      return
    }

    if (req.method === 'POST' && url.pathname === '/api/pair') {
      const body = await readJson(req)
      const code = (body?.code as string | undefined)?.trim().toUpperCase()
      if (!code || code.length !== 6) {
        sendJson(res, 400, { error: 'invalid_code' })
        return
      }
      const cfg = deps.getConfig()
      const r = await httpPostJson<{
        token: string; bridge_id: string; restaurant_id: string;
        restaurant: { name: string; currency: string; default_locale: string };
        settings: BridgeConfig['settings']; role: string; name: string
      }>(`${cfg.apiBase}/api/print-bridge/pair`, null, {
        code,
        machine_name: os.hostname(),
        app_version: APP_VERSION,
        os_version: `${os.type()} ${os.release()}`,
      })
      if (r.status !== 200 || !r.body) {
        sendJson(res, r.status || 502, { error: 'pair_failed', status: r.status })
        return
      }
      deps.setConfig((c) => {
        c.token = r.body!.token
        c.bridgeId = r.body!.bridge_id
        c.restaurantId = r.body!.restaurant_id
        c.restaurant = r.body!.restaurant
        c.settings = { ...c.settings, ...r.body!.settings }
      })
      deps.reconnect()
      sendJson(res, 200, { ok: true })
      return
    }

    if (req.method === 'POST' && url.pathname === '/api/printer') {
      const body = await readJson(req)
      const kind = body?.kind as 'usb' | 'lan' | undefined
      if (kind === 'usb' && typeof body?.target === 'string') {
        deps.setConfig((c) => { c.printer = { kind: 'usb', target: body.target as string } })
        sendJson(res, 200, { ok: true })
        return
      }
      if (kind === 'lan' && typeof body?.host === 'string') {
        const port = Number(body?.port) || 9100
        deps.setConfig((c) => { c.printer = { kind: 'lan', host: body.host as string, port } })
        sendJson(res, 200, { ok: true })
        return
      }
      sendJson(res, 400, { error: 'invalid_printer' })
      return
    }

    if (req.method === 'POST' && url.pathname === '/api/test-print') {
      const cfg = deps.getConfig()
      if (!cfg.printer) { sendJson(res, 400, { error: 'no_printer' }); return }
      try {
        await printEvent(
          {
            kind: 'test',
            order_id: '00000000-0000-0000-0000-000000000000',
            order_number: 999,
            created_at: new Date().toISOString(),
            status: 'pending',
            table: { number: 1, label: 'TEST' },
            customer_note: 'Impression de test locale',
            currency: cfg.restaurant?.currency ?? 'MAD',
            total_amount: 67.5,
            items: [
              { qty: 2, name_fr: 'Tajine kefta', name_ar: 'طاجين كفتة', name_en: 'Kefta tagine', price: 55, note: 'Bien cuit' },
              { qty: 1, name_fr: 'Coca 33cl', name_ar: null, name_en: 'Coke 33cl', price: 12.5, note: null },
            ],
            render_hints: {
              locale: cfg.settings.locale,
              paper_width_mm: cfg.settings.paper_width_mm,
              show_logo: cfg.settings.show_logo,
              bridge_role: 'kitchen',
              bridge_name: cfg.restaurant?.name ?? 'ScanEat',
            },
          },
          cfg.printer,
          cfg.settings,
        )
        sendJson(res, 200, { ok: true })
      } catch (e) {
        sendJson(res, 500, { error: (e as Error).message })
      }
      return
    }

    sendJson(res, 404, { error: 'not_found' })
  })

  server.listen(LOOPBACK_PORT, '127.0.0.1', () => {
    // log handled by caller
  })
  return server
}

async function readJson(req: http.IncomingMessage): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    let buf = ''
    req.setEncoding('utf8')
    req.on('data', (c) => (buf += c))
    req.on('end', () => {
      try { resolve(JSON.parse(buf)) } catch { resolve(null) }
    })
    req.on('error', () => resolve(null))
  })
}

const INLINE_HTML = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>ScanEat Bridge</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body{font:14px/1.5 -apple-system,Segoe UI,Roboto,sans-serif;background:#FAFAF7;color:#222;margin:0;padding:24px;}
  .card{max-width:520px;margin:0 auto;background:#fff;border:1px solid #E5E1D8;border-radius:12px;padding:20px;}
  h1{font-size:18px;margin:0 0 4px;}
  p.sub{color:#666;font-size:13px;margin:0 0 16px;}
  label{display:block;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#888;margin-top:14px;margin-bottom:4px;}
  input,select{width:100%;padding:8px 10px;border:1px solid #E5E1D8;border-radius:6px;box-sizing:border-box;font:inherit;}
  button{padding:9px 14px;border:0;border-radius:6px;background:#C9501C;color:#fff;font-weight:600;cursor:pointer;margin-top:14px;}
  button.secondary{background:#fff;color:#333;border:1px solid #E5E1D8;}
  .row{display:flex;gap:8px;align-items:center;}
  .status{display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:600;}
  .ok{background:#DDF4DE;color:#2E7C40;}
  .warn{background:#FFE9D6;color:#A04A12;}
  pre{background:#1c1c1c;color:#eee;padding:12px;border-radius:6px;font-size:11px;overflow:auto;max-height:240px;}
</style></head>
<body><div class="card" id="root">Chargement…</div>
<script>
  async function api(p,m='GET',b){const r=await fetch(p,{method:m,headers:{'content-type':'application/json'},body:b?JSON.stringify(b):undefined});return r.json();}
  async function render(){
    const s=await api('/api/state');
    let html='<h1>ScanEat Bridge</h1>';
    if(!s.paired){
      html+='<p class="sub">Pas encore associé. Entrez le code 6 caractères depuis votre tableau de bord.</p>';
      html+='<label>Code d\\'association</label><input id="code" maxlength="6" autocapitalize="characters" style="font-family:monospace;font-size:20px;letter-spacing:6px;text-align:center;text-transform:uppercase">';
      html+='<button onclick="pair()">Associer</button>';
    } else {
      html+='<p class="sub"><strong>'+(s.restaurant?.name??'')+'</strong> · <span class="status '+(s.printerOk?'ok':'warn')+'">'+(s.printerOk?'Imprimante OK':'Imprimante non détectée')+'</span></p>';
      const prn=await api('/api/printers');
      html+='<label>Imprimante USB (Windows)</label>';
      html+='<select id="usb"><option value="">— choisir —</option>'+prn.printers.map(p=>'<option '+ (s.printer&&s.printer.kind==='usb'&&s.printer.target===p?'selected':'') +'>'+p+'</option>').join('')+'</select>';
      html+='<button class="secondary" onclick="saveUSB()">Utiliser cette imprimante USB</button>';
      html+='<label>OU Imprimante réseau (IP:port)</label>';
      const lan=s.printer&&s.printer.kind==='lan'?s.printer.host+':'+s.printer.port:'';
      html+='<input id="lan" placeholder="192.168.1.50:9100" value="'+lan+'">';
      html+='<button class="secondary" onclick="saveLAN()">Utiliser cette imprimante réseau</button>';
      html+='<hr style="margin:18px 0;border:0;border-top:1px solid #E5E1D8">';
      html+='<button onclick="test()">Test d\\'impression</button>';
      html+='<button class="secondary" onclick="logs()">Voir les logs</button>';
      html+='<pre id="logs" style="display:none"></pre>';
    }
    document.getElementById('root').innerHTML=html;
  }
  async function pair(){const code=document.getElementById('code').value.trim().toUpperCase();const r=await api('/api/pair','POST',{code});if(r.error){alert('Erreur: '+r.error);return}render();}
  async function saveUSB(){const t=document.getElementById('usb').value;if(!t){alert('Choisissez une imprimante');return}await api('/api/printer','POST',{kind:'usb',target:t});render();}
  async function saveLAN(){const v=document.getElementById('lan').value.trim();const m=v.match(/^([\\d.]+):(\\d+)$/);if(!m){alert('Format: IP:port');return}await api('/api/printer','POST',{kind:'lan',host:m[1],port:Number(m[2])});render();}
  async function test(){const r=await api('/api/test-print','POST',{});if(r.error)alert('Erreur: '+r.error);else alert('Test envoyé. Vérifiez l\\'imprimante.');}
  async function logs(){const r=await api('/api/logs');const el=document.getElementById('logs');el.style.display='block';el.textContent=r.logs.map(l=>'['+l.ts+'] '+(l.level||'info').toUpperCase()+' '+l.msg).join('\\n');}
  render();
</script></body></html>`
