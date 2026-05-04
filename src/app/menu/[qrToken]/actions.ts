'use server'

import { createClient } from '@/lib/supabase/server'
import { placeOrderSchema, type PlaceOrderValues } from '@/lib/validations/order'
import { serviceRequestSchema, type ServiceRequestValues } from '@/lib/validations/service-request'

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

  return {
    success: true,
    data: data as unknown as { order_id: string; order_number: number; total_amount: number; currency: string },
  }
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
  return { success: true }
}
