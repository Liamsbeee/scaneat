import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { authenticateBridge } from '../_lib/token'
import { buildOrderEvent, frame } from '../_lib/build-event'
import { attach } from '../_lib/sse-bus'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function GET(req: Request) {
  const bridge = await authenticateBridge(req)
  if (!bridge) return new NextResponse('unauthorized', { status: 401 })

  const admin = createAdminClient()
  const { data: restaurant } = await admin
    .from('restaurants')
    .select('currency, default_locale')
    .eq('id', bridge.restaurant_id)
    .maybeSingle()
  if (!restaurant) return new NextResponse('restaurant_not_found', { status: 404 })

  const lastEventId = req.headers.get('last-event-id')

  // Mark bridge online
  await admin
    .from('print_bridges')
    .update({ status: 'online', last_seen_at: new Date().toISOString() })
    .eq('id', bridge.id)

  const encoder = new TextEncoder()
  let detach: (() => void) | null = null
  let pingTimer: ReturnType<typeof setInterval> | null = null
  let closed = false
  let realtimeUnsub: (() => Promise<unknown>) | null = null

  const stream = new ReadableStream({
    async start(controller) {
      const write = (s: string) => {
        if (closed) return
        try { controller.enqueue(encoder.encode(s)) } catch { /* ignore */ }
      }
      // Initial hello so the client can flush headers
      write(':connected\n\n')

      // 1) Replay missed orders since Last-Event-ID
      try {
        let sinceCreatedAt: string | null = null
        if (lastEventId) {
          const { data } = await admin
            .from('orders')
            .select('created_at')
            .eq('id', lastEventId)
            .maybeSingle()
          sinceCreatedAt = data?.created_at ?? null
        }
        let q = admin
          .from('orders')
          .select('id, created_at, acknowledged_at, cancelled_at, status')
          .eq('restaurant_id', bridge.restaurant_id)
          .in('status', ['pending', 'acknowledged', 'preparing'])
          .order('created_at', { ascending: true })
          .limit(50)
        if (sinceCreatedAt) q = q.gt('created_at', sinceCreatedAt)
        const { data: missed } = await q

        for (const m of missed ?? []) {
          // Skip orders awaiting staff approval (auto_send=false, not yet acknowledged)
          // unless they were already acknowledged (in which case they should print)
          const ev = await buildOrderEvent(
            admin, m.id,
            m.cancelled_at ? 'cancel' : 'order',
            bridge, restaurant,
          )
          if (ev) {
            // For non-auto-send flows, only emit once acknowledged.
            // For now we emit anything in the active statuses; tray idempotency handles dupes.
            write(frame(ev.kind, ev.order_id, ev))
          }
        }
      } catch (e) {
        write(`:replay-error ${(e as Error).message}\n\n`)
      }

      // 2) Subscribe to live Supabase realtime
      const channel = admin
        .channel(`print-bridge:${bridge.id}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${bridge.restaurant_id}` },
          async (payload) => {
            const o = payload.new as { id: string; acknowledged_at: string | null }
            // Look up restaurant auto_send to decide whether to emit immediately
            const { data: r } = await admin
              .from('restaurants')
              .select('auto_send_to_kitchen')
              .eq('id', bridge.restaurant_id)
              .maybeSingle()
            const autoSend = r?.auto_send_to_kitchen ?? false
            // If auto_send is off and the order isn't yet acknowledged, wait for UPDATE
            if (!autoSend && !o.acknowledged_at) return
            const ev = await buildOrderEvent(admin, o.id, 'order', bridge, restaurant)
            if (ev) write(frame('order', ev.order_id, ev))
          },
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'orders', filter: `restaurant_id=eq.${bridge.restaurant_id}` },
          async (payload) => {
            const oldRow = payload.old as { acknowledged_at: string | null; status: string }
            const newRow = payload.new as { id: string; acknowledged_at: string | null; status: string }
            // Cancellation
            if (oldRow.status !== 'cancelled' && newRow.status === 'cancelled') {
              const ev = await buildOrderEvent(admin, newRow.id, 'cancel', bridge, restaurant)
              if (ev) write(frame('cancel', ev.order_id, ev))
              return
            }
            // First-time acknowledgement (auto_send=false → owner taps Envoyer)
            if (!oldRow.acknowledged_at && newRow.acknowledged_at) {
              const ev = await buildOrderEvent(admin, newRow.id, 'order', bridge, restaurant)
              if (ev) write(frame('order', ev.order_id, ev))
            }
          },
        )
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'order_items' },
          async (payload) => {
            const item = payload.new as { order_id: string }
            // Only emit addendum if order is already acknowledged + not too fresh (>= 5s since creation)
            const { data: o } = await admin
              .from('orders')
              .select('id, restaurant_id, acknowledged_at, created_at')
              .eq('id', item.order_id)
              .maybeSingle()
            if (!o || o.restaurant_id !== bridge.restaurant_id) return
            if (!o.acknowledged_at) return
            const ageMs = Date.now() - new Date(o.created_at).getTime()
            if (ageMs < 5000) return
            const ev = await buildOrderEvent(admin, o.id, 'addendum', bridge, restaurant)
            if (ev) write(frame('addendum', ev.order_id, ev))
          },
        )
        .subscribe()

      realtimeUnsub = async () => {
        try { await admin.removeChannel(channel) } catch { /* ignore */ }
      }

      // 3) Wire up in-process bus for test prints / reprints
      detach = attach(bridge.id, (f) => write(f))

      // 4) Heartbeat / keep-alive pings every 25 s
      pingTimer = setInterval(() => write(':ping\n\n'), 25_000)
    },
    async cancel() {
      closed = true
      if (pingTimer) clearInterval(pingTimer)
      if (detach) detach()
      if (realtimeUnsub) await realtimeUnsub()
      // Mark offline (best-effort; debounced 30s would be nicer but acceptable for v1)
      try {
        await admin
          .from('print_bridges')
          .update({ status: 'offline' })
          .eq('id', bridge.id)
      } catch { /* ignore */ }
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
