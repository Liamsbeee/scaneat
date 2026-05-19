import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { buildOrderEvent, frame } from '../_lib/build-event'
import { publish } from '../_lib/sse-bus'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Schema = z.object({
  bridge_id: z.string().uuid(),
  order_id: z.string().uuid(),
})

export async function POST(req: Request) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: unknown
  try { body = await req.json() } catch { return NextResponse.json({ error: 'invalid_body' }, { status: 400 }) }
  const parsed = Schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'invalid_body' }, { status: 400 })

  const admin = createAdminClient()
  const { data: bridge } = await admin
    .from('print_bridges')
    .select('id, restaurant_id, role, name, settings_json')
    .eq('id', parsed.data.bridge_id)
    .maybeSingle()
  if (!bridge) return NextResponse.json({ error: 'bridge_not_found' }, { status: 404 })

  const { data: ok } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: bridge.restaurant_id })
  if (!ok) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const { data: order } = await admin
    .from('orders')
    .select('id, restaurant_id')
    .eq('id', parsed.data.order_id)
    .maybeSingle()
  if (!order || order.restaurant_id !== bridge.restaurant_id) {
    return NextResponse.json({ error: 'order_not_found' }, { status: 404 })
  }

  const { data: restaurant } = await admin
    .from('restaurants')
    .select('currency, default_locale')
    .eq('id', bridge.restaurant_id)
    .maybeSingle()
  if (!restaurant) return NextResponse.json({ error: 'restaurant_not_found' }, { status: 404 })

  const ev = await buildOrderEvent(
    admin, parsed.data.order_id, 'reprint',
    { role: bridge.role, name: bridge.name, settings_json: bridge.settings_json as Record<string, unknown> },
    restaurant,
  )
  if (!ev) return NextResponse.json({ error: 'build_failed' }, { status: 500 })
  const n = publish(bridge.id, frame('reprint', ev.order_id, ev))
  return NextResponse.json({ delivered: n, online: n > 0 })
}
