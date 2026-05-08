'use server'

import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { sendPushNotification } from '@/app/[locale]/kitchen/push-actions'
import { newOrderPush, serviceRequestPush } from '@/lib/push-strings'
import { placeOrderSchema, type PlaceOrderValues } from '@/lib/validations/order'
import { serviceRequestSchema, type ServiceRequestValues } from '@/lib/validations/service-request'
import type { Database } from '@/types/database'

function serviceRole() {
  return createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function placeOrder(values: PlaceOrderValues) {
  const parsed = placeOrderSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_order', {
    p_qr_token: parsed.data.qr_token,
    p_items:    parsed.data.items as never,
    p_note:     parsed.data.note || undefined,
  })

  if (error) return { error: error.message }

  const result = data as unknown as { order_id: string; order_number: number; total_amount: number; currency: string }

  // Fire kitchen push. Awaited (not fire-and-forget) because Vercel may
  // terminate the function as soon as we return — push is best-effort, swallow
  // errors so a push failure can never block the customer's order confirmation.
  try {
    const admin = serviceRole()
    const { data: tbl } = await admin
      .from('tables')
      .select('restaurant_id, restaurants(default_locale)')
      .eq('qr_token', parsed.data.qr_token)
      .maybeSingle()
    if (tbl) {
      const locale = (tbl.restaurants as { default_locale: string } | null)?.default_locale ?? 'fr'
      await sendPushNotification(
        tbl.restaurant_id,
        newOrderPush(locale, result.order_number, parsed.data.items.length),
        'kitchen',
      )
    }
  } catch {
    // best-effort
  }

  return { success: true, data: result }
}

export async function requestService(values: ServiceRequestValues) {
  const parsed = serviceRequestSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createClient()
  const { error } = await supabase.rpc('create_service_request', {
    p_qr_token: parsed.data.qr_token,
    p_type:     parsed.data.type,
    p_note:     parsed.data.note || undefined,
  })

  if (error) return { error: error.message }

  try {
    const admin = serviceRole()
    const { data: tbl } = await admin
      .from('tables')
      .select('restaurant_id, label, table_number, restaurants(default_locale)')
      .eq('qr_token', parsed.data.qr_token)
      .maybeSingle()
    if (tbl) {
      const locale = (tbl.restaurants as { default_locale: string } | null)?.default_locale ?? 'fr'
      await sendPushNotification(
        tbl.restaurant_id,
        serviceRequestPush(
          locale,
          parsed.data.type,
          { label: tbl.label, table_number: tbl.table_number },
          parsed.data.note || null,
        ),
        'waiter',
      )
    }
  } catch {
    // best-effort
  }

  return { success: true }
}
