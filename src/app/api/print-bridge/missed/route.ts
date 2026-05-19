import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { authenticateBridge } from '../_lib/token'
import { buildOrderEvent } from '../_lib/build-event'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const bridge = await authenticateBridge(req)
  if (!bridge) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const since = url.searchParams.get('since')

  const admin = createAdminClient()
  const { data: restaurant } = await admin
    .from('restaurants')
    .select('currency, default_locale, auto_send_to_kitchen')
    .eq('id', bridge.restaurant_id)
    .maybeSingle()
  if (!restaurant) return NextResponse.json({ error: 'restaurant_not_found' }, { status: 404 })

  let sinceCreatedAt: string | null = null
  if (since) {
    const { data } = await admin
      .from('orders')
      .select('created_at')
      .eq('id', since)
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
  const { data: orders } = await q

  const events = []
  for (const o of orders ?? []) {
    if (!restaurant.auto_send_to_kitchen && !o.acknowledged_at) continue
    const ev = await buildOrderEvent(
      admin, o.id,
      o.cancelled_at ? 'cancel' : 'order',
      bridge, { currency: restaurant.currency, default_locale: restaurant.default_locale },
    )
    if (ev) events.push(ev)
  }

  return NextResponse.json({ events })
}
