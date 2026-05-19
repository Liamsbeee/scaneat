'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { restaurantSettingsSchema, type RestaurantSettingsValues } from '@/lib/validations/restaurant'

export async function updateRestaurant(restaurantId: string, values: RestaurantSettingsValues) {
  const parsed = restaurantSettingsSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createClient()

  // Authorization: must be owner
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }
  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: restaurantId })
  if (!isOwner) return { error: 'Forbidden' }

  const payload = {
    name:           parsed.data.name,
    default_locale: parsed.data.default_locale,
    currency:       parsed.data.currency,
    theme_accent:   parsed.data.theme_accent || null,
    logo_url:       parsed.data.logo_url || null,
  }

  const { error } = await supabase.from('restaurants').update(payload).eq('id', restaurantId)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

const HoursSchema = z.record(
  z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']),
  z.tuple([z.string().regex(/^\d{2}:\d{2}$/), z.string().regex(/^\d{2}:\d{2}$/)]).nullable(),
)

const OperationsSchema = z.object({
  restaurant_id: z.string().uuid(),
  is_paused: z.boolean(),
  auto_send_to_kitchen: z.boolean(),
  service_hours: HoursSchema.nullable(),
})

export async function updateOperations(input: z.infer<typeof OperationsSchema>) {
  const parsed = OperationsSchema.safeParse(input)
  if (!parsed.success) return { error: 'invalid_input' as const }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'unauthenticated' as const }

  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', {
    p_restaurant_id: parsed.data.restaurant_id,
  })
  if (!isOwner) return { error: 'forbidden' as const }

  const { error } = await supabase
    .from('restaurants')
    .update({
      is_paused: parsed.data.is_paused,
      auto_send_to_kitchen: parsed.data.auto_send_to_kitchen,
      service_hours_json: parsed.data.service_hours,
    })
    .eq('id', parsed.data.restaurant_id)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { ok: true as const }
}
