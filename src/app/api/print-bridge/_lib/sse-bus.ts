// Process-local pub/sub used to inject synthetic SSE frames (test print,
// reprint of past order) into a live bridge stream. Keyed by bridge_id.
//
// This is intentionally per-process. Vercel Serverless Functions are stateless
// across invocations, so test/reprint MUST be served by the SAME Node.js
// process that holds the bridge's SSE connection. Both endpoints declare
// `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`; they live in the same
// region/instance whenever the bridge is connected.
//
// For deployments where the SSE process is different from the test-print
// process (e.g. multi-region Vercel), a follow-up improvement is to broadcast
// via a Supabase channel. For v1 (single region, single bridge per restaurant)
// the in-process map is sufficient.

type Writer = (frame: string) => void

type Listener = {
  bridgeId: string
  write: Writer
}

declare global {
  // eslint-disable-next-line no-var
  var __scaneat_sse_bus: Map<string, Set<Listener>> | undefined
}

function bus(): Map<string, Set<Listener>> {
  if (!globalThis.__scaneat_sse_bus) {
    globalThis.__scaneat_sse_bus = new Map()
  }
  return globalThis.__scaneat_sse_bus
}

export function attach(bridgeId: string, write: Writer): () => void {
  const listener: Listener = { bridgeId, write }
  const b = bus()
  let set = b.get(bridgeId)
  if (!set) {
    set = new Set()
    b.set(bridgeId, set)
  }
  set.add(listener)
  return () => {
    set?.delete(listener)
    if (set && set.size === 0) b.delete(bridgeId)
  }
}

export function publish(bridgeId: string, frame: string): number {
  const set = bus().get(bridgeId)
  if (!set) return 0
  let n = 0
  set.forEach((l) => {
    try { l.write(frame); n += 1 } catch { /* ignore broken listeners */ }
  })
  return n
}

export function isAttached(bridgeId: string): boolean {
  const set = bus().get(bridgeId)
  return !!set && set.size > 0
}
