'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

const RoleSchema = z.enum(['kitchen', 'counter', 'both'])

export async function createPairingCode(restaurantId: string, role: string, name: string) {
  const parsedRole = RoleSchema.safeParse(role)
  if (!parsedRole.success) return { error: 'invalid_role' as const }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_print_bridge_pairing', {
    p_restaurant_id: restaurantId,
    p_role: parsedRole.data,
    p_name: name.trim().slice(0, 60) || 'Imprimante',
  })
  if (error) return { error: error.message }
  return { code: data as string }
}

const SettingsSchema = z.object({
  bridge_id: z.string().uuid(),
  paper_width_mm: z.union([z.literal(58), z.literal(80)]),
  locale: z.enum(['fr', 'ar-MA', 'en']),
  show_logo: z.boolean(),
  show_table: z.boolean(),
  beep: z.boolean(),
  cut: z.boolean(),
  cash_drawer: z.boolean(),
  font_size: z.enum(['normal', 'large']),
  name: z.string().min(1).max(60),
  role: RoleSchema,
})

export async function updateBridgeSettings(input: z.infer<typeof SettingsSchema>) {
  const parsed = SettingsSchema.safeParse(input)
  if (!parsed.success) return { error: 'invalid_input' }
  const { bridge_id, name, role, ...settings } = parsed.data

  const supabase = await createClient()
  const { error } = await supabase
    .from('print_bridges')
    .update({ name, role, settings_json: settings })
    .eq('id', bridge_id)
  if (error) return { error: error.message }
  revalidatePath('/dashboard/printers', 'page')
  return { ok: true }
}

export async function revokeBridge(bridgeId: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('print_bridges')
    .update({ status: 'revoked' })
    .eq('id', bridgeId)
  if (error) return { error: error.message }
  revalidatePath('/dashboard/printers', 'page')
  return { ok: true }
}

export async function deleteBridge(bridgeId: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('print_bridges').delete().eq('id', bridgeId)
  if (error) return { error: error.message }
  revalidatePath('/dashboard/printers', 'page')
  return { ok: true }
}

export async function testPrint(bridgeId: string) {
  const res = await fetch(getBaseUrl() + '/api/print-bridge/test', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: await getCookieHeader() },
    body: JSON.stringify({ bridge_id: bridgeId }),
    cache: 'no-store',
  })
  if (!res.ok) {
    const j = await res.json().catch(() => ({}))
    return { error: (j.error as string) || 'request_failed' }
  }
  return res.json()
}

export async function reprintOrder(bridgeId: string, orderId: string) {
  const res = await fetch(getBaseUrl() + '/api/print-bridge/reprint', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: await getCookieHeader() },
    body: JSON.stringify({ bridge_id: bridgeId, order_id: orderId }),
    cache: 'no-store',
  })
  if (!res.ok) {
    const j = await res.json().catch(() => ({}))
    return { error: (j.error as string) || 'request_failed' }
  }
  return res.json()
}

function getBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
  )
}

async function getCookieHeader(): Promise<string> {
  const { cookies } = await import('next/headers')
  const store = await cookies()
  return store.getAll().map((c) => `${c.name}=${c.value}`).join('; ')
}
