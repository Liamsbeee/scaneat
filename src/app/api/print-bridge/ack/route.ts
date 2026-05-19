import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { authenticateBridge } from '../_lib/token'
import type { TablesUpdate } from '@/types/database'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Schema = z.object({
  order_id: z.string().uuid(),
  event_kind: z.enum(['order', 'addendum', 'cancel', 'reprint', 'test']),
  printed_at: z.string().datetime().optional(),
  result: z.enum(['ok', 'failed']).default('ok'),
})

export async function POST(req: Request) {
  const bridge = await authenticateBridge(req)
  if (!bridge) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: unknown
  try { body = await req.json() } catch { return NextResponse.json({ error: 'invalid_body' }, { status: 400 }) }
  const parsed = Schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'invalid_body' }, { status: 400 })

  const admin = createAdminClient()
  const update: TablesUpdate<'print_bridges'> = {
    last_seen_at: new Date().toISOString(),
    status: 'online',
  }

  if (parsed.data.result === 'ok' && parsed.data.event_kind !== 'reprint' && parsed.data.event_kind !== 'test') {
    update.last_printed_order_id = parsed.data.order_id
    update.last_printed_at = parsed.data.printed_at ?? new Date().toISOString()
    const { data: cur } = await admin
      .from('print_bridges')
      .select('prints_total, prints_30d')
      .eq('id', bridge.id)
      .maybeSingle()
    update.prints_total = (cur?.prints_total ?? 0) + 1
    update.prints_30d = (cur?.prints_30d ?? 0) + 1
  }

  await admin.from('print_bridges').update(update).eq('id', bridge.id)
  return NextResponse.json({ ok: true })
}
