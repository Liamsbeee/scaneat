import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

type Json = Database['public']['Tables']['order_items']['Row']['name']

export type BridgeOrderEvent = {
  kind: 'order' | 'addendum' | 'cancel' | 'reprint' | 'test'
  order_id: string
  order_number: number
  created_at: string
  status: string
  table: { number: number; label: string | null } | null
  customer_note: string | null
  currency: string
  total_amount: number
  items: Array<{
    qty: number
    name_fr: string
    name_ar: string | null
    name_en: string | null
    price: number
    note: string | null
  }>
  render_hints: {
    locale: 'fr' | 'ar-MA' | 'en'
    paper_width_mm: 58 | 80
    show_logo: boolean
    bridge_role: 'kitchen' | 'counter' | 'both'
    bridge_name: string
  }
}

function pickName(name: Json | null | undefined, key: string): string {
  if (!name || typeof name !== 'object' || Array.isArray(name)) return ''
  const v = (name as Record<string, unknown>)[key]
  return typeof v === 'string' ? v : ''
}

export async function buildOrderEvent(
  admin: SupabaseClient<Database>,
  orderId: string,
  kind: BridgeOrderEvent['kind'],
  bridge: { role: string; name: string; settings_json: Record<string, unknown> },
  restaurant: { currency: string; default_locale: string },
): Promise<BridgeOrderEvent | null> {
  const [orderRes, itemsRes] = await Promise.all([
    admin
      .from('orders')
      .select('id, order_number, created_at, status, customer_note, total_amount, table_id')
      .eq('id', orderId)
      .maybeSingle(),
    admin
      .from('order_items')
      .select('quantity, name, price, note')
      .eq('order_id', orderId),
  ])
  const order = orderRes.data
  if (!order) return null

  let table: { number: number; label: string | null } | null = null
  if (order.table_id) {
    const { data: t } = await admin
      .from('tables')
      .select('table_number, label')
      .eq('id', order.table_id)
      .maybeSingle()
    if (t) table = { number: t.table_number, label: t.label }
  }

  const settings = bridge.settings_json as {
    paper_width_mm?: 58 | 80
    locale?: 'fr' | 'ar-MA' | 'en'
    show_logo?: boolean
  }

  const items = (itemsRes.data ?? []).map((it) => ({
    qty: it.quantity,
    name_fr: pickName(it.name, 'fr'),
    name_ar: pickName(it.name, 'ar-MA') || null,
    name_en: pickName(it.name, 'en') || null,
    price: Number(it.price),
    note: it.note,
  }))

  const locale = settings.locale ?? (restaurant.default_locale as 'fr' | 'ar-MA' | 'en') ?? 'fr'

  return {
    kind,
    order_id: order.id,
    order_number: order.order_number,
    created_at: order.created_at,
    status: order.status,
    table,
    customer_note: order.customer_note,
    currency: restaurant.currency,
    total_amount: Number(order.total_amount),
    items,
    render_hints: {
      locale: ['fr', 'ar-MA', 'en'].includes(locale) ? locale : 'fr',
      paper_width_mm: settings.paper_width_mm === 58 ? 58 : 80,
      show_logo: settings.show_logo !== false,
      bridge_role: (bridge.role as 'kitchen' | 'counter' | 'both') ?? 'kitchen',
      bridge_name: bridge.name,
    },
  }
}

export function buildTestEvent(
  bridge: { role: string; name: string; settings_json: Record<string, unknown> },
  restaurant: { currency: string; default_locale: string },
): BridgeOrderEvent {
  const settings = bridge.settings_json as {
    paper_width_mm?: 58 | 80
    locale?: 'fr' | 'ar-MA' | 'en'
    show_logo?: boolean
  }
  const locale = settings.locale ?? (restaurant.default_locale as 'fr' | 'ar-MA' | 'en') ?? 'fr'
  return {
    kind: 'test',
    order_id: '00000000-0000-0000-0000-000000000000',
    order_number: 999,
    created_at: new Date().toISOString(),
    status: 'pending',
    table: { number: 1, label: 'TEST' },
    customer_note: 'Impression de test — ScanEat',
    currency: restaurant.currency,
    total_amount: 67.5,
    items: [
      { qty: 2, name_fr: 'Tajine kefta', name_ar: 'طاجين كفتة', name_en: 'Kefta tagine', price: 55, note: 'Bien cuit' },
      { qty: 1, name_fr: 'Coca 33cl', name_ar: 'كوكا 33', name_en: 'Coke 33cl', price: 12.5, note: null },
    ],
    render_hints: {
      locale: ['fr', 'ar-MA', 'en'].includes(locale) ? locale : 'fr',
      paper_width_mm: settings.paper_width_mm === 58 ? 58 : 80,
      show_logo: settings.show_logo !== false,
      bridge_role: (bridge.role as 'kitchen' | 'counter' | 'both') ?? 'kitchen',
      bridge_name: bridge.name,
    },
  }
}

export function frame(event: string, id: string | null, data: unknown): string {
  let s = ''
  if (id) s += `id: ${id}\n`
  s += `event: ${event}\n`
  s += `data: ${JSON.stringify(data)}\n\n`
  return s
}
