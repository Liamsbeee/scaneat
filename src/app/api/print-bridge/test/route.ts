import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient as createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { buildTestEvent, frame } from '../_lib/build-event'
import { publish } from '../_lib/sse-bus'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Schema = z.object({ bridge_id: z.string().uuid() })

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

  // Verify caller owns this restaurant
  const { data: ok } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: bridge.restaurant_id })
  if (!ok) return NextResponse.json({ error: 'forbidden' }, { status: 403 })

  const { data: restaurant } = await admin
    .from('restaurants')
    .select('currency, default_locale')
    .eq('id', bridge.restaurant_id)
    .maybeSingle()
  if (!restaurant) return NextResponse.json({ error: 'restaurant_not_found' }, { status: 404 })

  const ev = buildTestEvent(
    { role: bridge.role, name: bridge.name, settings_json: bridge.settings_json as Record<string, unknown> },
    restaurant,
  )
  const n = publish(bridge.id, frame('test', ev.order_id, ev))
  return NextResponse.json({ delivered: n, online: n > 0 })
}
