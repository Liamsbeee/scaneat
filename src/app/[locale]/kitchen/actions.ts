'use server'

import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { sendPushNotification } from './push-actions'
import { orderReadyPush } from '@/lib/push-strings'
import type { Database } from '@/types/database'

function serviceRole() {
  return createServiceClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function updateOrderStatusAction(
  orderId: string,
  newStatus: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_order_status', {
    p_order_id: orderId,
    p_new_status: newStatus,
  })
  if (error) return { error: error.message }

  // When kitchen marks an order ready, push the waiter so they pick it up
  // even if no waiter tab is open. Awaited rather than fire-and-forget because
  // Vercel may terminate the function as soon as we return.
  if (newStatus === 'ready') {
    try {
      const admin = serviceRole()
      const { data: order } = await admin
        .from('orders')
        .select('restaurant_id, order_number, restaurants(default_locale)')
        .eq('id', orderId)
        .maybeSingle()
      if (order) {
        const locale = (order.restaurants as { default_locale: string } | null)?.default_locale ?? 'fr'
        await sendPushNotification(
          order.restaurant_id,
          orderReadyPush(locale, order.order_number),
          'waiter',
        )
      }
    } catch {
      // Push is best-effort — never block the status transition on push errors.
    }
  }

  return {}
}
