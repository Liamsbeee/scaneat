'use server'

import { revalidatePath } from 'next/cache'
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
