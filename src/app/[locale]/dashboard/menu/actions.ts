'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { categorySchema, type CategoryValues } from '@/lib/validations/menu'

async function authorizeOwner(restaurantId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const, supabase: null }
  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: restaurantId })
  if (!isOwner) return { error: 'Forbidden' as const, supabase: null }
  return { error: null, supabase }
}

export async function createCategory(restaurantId: string, values: CategoryValues) {
  const parsed = categorySchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const { error: authErr, supabase } = await authorizeOwner(restaurantId)
  if (authErr) return { error: authErr }

  const { count } = await supabase!
    .from('menu_categories')
    .select('id', { count: 'exact', head: true })
    .eq('restaurant_id', restaurantId)

  const { error } = await supabase!.from('menu_categories').insert({
    restaurant_id: restaurantId,
    name:          parsed.data.name,
    is_active:     parsed.data.is_active,
    display_order: count ?? 0,
  })
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateCategory(id: string, restaurantId: string, values: CategoryValues) {
  const parsed = categorySchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const { error: authErr, supabase } = await authorizeOwner(restaurantId)
  if (authErr) return { error: authErr }

  const { error } = await supabase!.from('menu_categories').update({
    name:      parsed.data.name,
    is_active: parsed.data.is_active,
  }).eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteCategory(id: string, restaurantId: string) {
  const { error: authErr, supabase } = await authorizeOwner(restaurantId)
  if (authErr) return { error: authErr }

  const { error } = await supabase!.from('menu_categories').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function reorderCategories(restaurantId: string, orderedIds: string[]) {
  const { error: authErr, supabase } = await authorizeOwner(restaurantId)
  if (authErr) return { error: authErr }

  const updates = orderedIds.map((id, idx) =>
    supabase!.from('menu_categories').update({ display_order: idx }).eq('id', id),
  )
  const results = await Promise.all(updates)
  const firstErr = results.find((r) => r.error)
  if (firstErr?.error) return { error: firstErr.error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}
