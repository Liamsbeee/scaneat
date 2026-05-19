// In-process token bucket. Sufficient for v1 (single instance per region).
declare global {
  // eslint-disable-next-line no-var
  var __scaneat_rl: Map<string, { count: number; reset: number }> | undefined
}

function store(): Map<string, { count: number; reset: number }> {
  if (!globalThis.__scaneat_rl) globalThis.__scaneat_rl = new Map()
  return globalThis.__scaneat_rl
}

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  const s = store()
  const cur = s.get(key)
  if (!cur || cur.reset < now) {
    s.set(key, { count: 1, reset: now + windowMs })
    return true
  }
  if (cur.count >= max) return false
  cur.count += 1
  return true
}

export function clientIp(req: Request): string {
  const xf = req.headers.get('x-forwarded-for')
  if (xf) return xf.split(',')[0].trim()
  const xr = req.headers.get('x-real-ip')
  if (xr) return xr
  return 'unknown'
}
