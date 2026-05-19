import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { generateToken, hashToken } from '../_lib/token'
import { rateLimit, clientIp } from '../_lib/rate-limit'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Schema = z.object({
  code: z.string().trim().length(6).regex(/^[A-Z0-9]+$/),
  machine_name: z.string().trim().max(120).optional(),
  app_version: z.string().trim().max(40).optional(),
  os_version: z.string().trim().max(120).optional(),
})

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (!rateLimit(`pair:${ip}`, 5, 60_000)) {
    return NextResponse.json({ error: 'too_many_requests' }, { status: 429 })
  }

  let body: unknown
  try { body = await req.json() } catch { return NextResponse.json({ error: 'invalid_body' }, { status: 400 }) }
  const parsed = Schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'invalid_body' }, { status: 400 })

  const code = parsed.data.code.toUpperCase()
  const admin = createAdminClient()

  const { data: pairing } = await admin
    .from('print_bridge_pairings')
    .select('*')
    .eq('code', code)
    .maybeSingle()

  if (!pairing) {
    return NextResponse.json({ error: 'invalid_code' }, { status: 404 })
  }
  if (pairing.locked) {
    return NextResponse.json({ error: 'code_locked' }, { status: 403 })
  }
  if (pairing.consumed_at) {
    return NextResponse.json({ error: 'code_already_used' }, { status: 410 })
  }
  if (new Date(pairing.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: 'code_expired' }, { status: 410 })
  }

  // Generate + store token
  const token = generateToken()
  const token_hash = hashToken(token)
  const token_prefix = token.slice(0, 12)

  const { data: bridge, error: insertErr } = await admin
    .from('print_bridges')
    .insert({
      restaurant_id: pairing.restaurant_id,
      name: pairing.name,
      role: pairing.role,
      token_hash,
      token_prefix,
      machine_name: parsed.data.machine_name ?? null,
      app_version: parsed.data.app_version ?? null,
      os_version: parsed.data.os_version ?? null,
      status: 'online',
      last_seen_at: new Date().toISOString(),
      settings_json: {
        paper_width_mm: 80,
        locale: 'fr',
        show_logo: true,
        beep: true,
        cut: true,
        cash_drawer: false,
      },
    })
    .select('id, restaurant_id, role, name, settings_json')
    .single()

  if (insertErr || !bridge) {
    return NextResponse.json({ error: 'insert_failed', detail: insertErr?.message }, { status: 500 })
  }

  await admin
    .from('print_bridge_pairings')
    .update({ consumed_at: new Date().toISOString(), consumed_bridge_id: bridge.id })
    .eq('code', code)

  const { data: restaurant } = await admin
    .from('restaurants')
    .select('id, name, logo_url, currency, default_locale, timezone')
    .eq('id', pairing.restaurant_id)
    .maybeSingle()

  return NextResponse.json({
    token,
    bridge_id: bridge.id,
    restaurant_id: bridge.restaurant_id,
    role: bridge.role,
    name: bridge.name,
    settings: bridge.settings_json,
    restaurant: restaurant ?? null,
  })
}
