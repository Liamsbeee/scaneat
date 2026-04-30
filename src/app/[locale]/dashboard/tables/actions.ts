'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { tableSchema, type TableValues } from '@/lib/validations/table'

async function authorizeOwner(restaurantId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const, supabase: null }
  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: restaurantId })
  if (!isOwner) return { error: 'Forbidden' as const, supabase: null }
  return { error: null, supabase }
}

async function authorizeOwnerForTable(tableId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' as const, supabase: null, restaurantId: null }
  const { data: row } = await supabase
    .from('tables')
    .select('restaurant_id')
    .eq('id', tableId)
    .maybeSingle()
  if (!row) return { error: 'Table not found' as const, supabase: null, restaurantId: null }
  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: row.restaurant_id })
  if (!isOwner) return { error: 'Forbidden' as const, supabase: null, restaurantId: null }
  return { error: null, supabase, restaurantId: row.restaurant_id }
}

export async function createTable(restaurantId: string, values: TableValues) {
  const parsed = tableSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const { error: authErr, supabase } = await authorizeOwner(restaurantId)
  if (authErr) return { error: authErr }

  const { error } = await supabase!.from('tables').insert({
    restaurant_id: restaurantId,
    table_number:  parsed.data.table_number,
    label:         parsed.data.label || null,
    is_active:     parsed.data.is_active,
  })
  if (error) {
    if (error.code === '23505') return { error: 'A table with that number already exists.' }
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateTable(id: string, values: TableValues) {
  const parsed = tableSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const { error: authErr, supabase } = await authorizeOwnerForTable(id)
  if (authErr) return { error: authErr }

  const { error } = await supabase!.from('tables').update({
    table_number: parsed.data.table_number,
    label:        parsed.data.label || null,
    is_active:    parsed.data.is_active,
  }).eq('id', id)
  if (error) {
    if (error.code === '23505') return { error: 'A table with that number already exists.' }
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteTable(id: string) {
  const { error: authErr, supabase } = await authorizeOwnerForTable(id)
  if (authErr) return { error: authErr }

  const { error } = await supabase!.from('tables').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}
