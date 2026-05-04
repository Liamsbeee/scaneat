'use server'

import { createClient } from '@/lib/supabase/server'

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
  return {}
}
