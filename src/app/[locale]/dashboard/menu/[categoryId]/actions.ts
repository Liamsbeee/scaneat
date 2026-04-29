'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { itemSchema, type ItemValues } from '@/lib/validations/menu'

async function authorizeOwnerForCategory(categoryId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const, supabase: null, restaurantId: null }

  const { data: category } = await supabase
    .from('menu_categories')
    .select('restaurant_id')
    .eq('id', categoryId)
    .maybeSingle()

  if (!category) return { error: 'Category not found' as const, supabase: null, restaurantId: null }

  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: category.restaurant_id })
  if (!isOwner) return { error: 'Forbidden' as const, supabase: null, restaurantId: null }

  return { error: null, supabase, restaurantId: category.restaurant_id }
}

async function authorizeOwnerForItem(itemId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const, supabase: null, restaurantId: null }

  const { data: item } = await supabase
    .from('menu_items')
    .select('restaurant_id')
    .eq('id', itemId)
    .maybeSingle()

  if (!item) return { error: 'Item not found' as const, supabase: null, restaurantId: null }

  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: item.restaurant_id })
  if (!isOwner) return { error: 'Forbidden' as const, supabase: null, restaurantId: null }

  return { error: null, supabase, restaurantId: item.restaurant_id }
}

export async function createItem(categoryId: string, values: ItemValues) {
  const parsed = itemSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const { error: authErr, supabase, restaurantId } = await authorizeOwnerForCategory(categoryId)
  if (authErr) return { error: authErr }

  const { count } = await supabase!
    .from('menu_items')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', categoryId)

  const { error } = await supabase!.from('menu_items').insert({
    restaurant_id: restaurantId!,
    category_id:   categoryId,
    name:          parsed.data.name,
    description:   parsed.data.description ?? {},
    price:         parsed.data.price,
    image_url:     parsed.data.image_url || null,
    image_source:  parsed.data.image_url ? 'uploaded' : 'uploaded',
    is_available:  parsed.data.is_available,
    display_order: count ?? 0,
  })
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateItem(itemId: string, values: ItemValues) {
  const parsed = itemSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const { error: authErr, supabase } = await authorizeOwnerForItem(itemId)
  if (authErr) return { error: authErr }

  const { error } = await supabase!.from('menu_items').update({
    name:         parsed.data.name,
    description:  parsed.data.description ?? {},
    price:        parsed.data.price,
    image_url:    parsed.data.image_url || null,
    is_available: parsed.data.is_available,
  }).eq('id', itemId)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteItem(itemId: string) {
  const { error: authErr, supabase } = await authorizeOwnerForItem(itemId)
  if (authErr) return { error: authErr }

  const { error } = await supabase!.from('menu_items').delete().eq('id', itemId)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function reorderItems(categoryId: string, orderedIds: string[]) {
  const { error: authErr, supabase } = await authorizeOwnerForCategory(categoryId)
  if (authErr) return { error: authErr }

  const updates = orderedIds.map((id, idx) =>
    supabase!.from('menu_items').update({ display_order: idx }).eq('id', id),
  )
  const results = await Promise.all(updates)
  const firstErr = results.find((r) => r.error)
  if (firstErr?.error) return { error: firstErr.error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}
