'use server'

import { createClient } from '@/lib/supabase/server'

export async function updateServiceRequestStatusAction(
  requestId: string,
  newStatus: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_service_request_status', {
    p_request_id: requestId,
    p_new_status: newStatus,
  })
  if (error) return { error: error.message }
  return {}
}

export async function updateOrderStatusForWaiterAction(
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
