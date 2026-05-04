import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

type MemberRole = Tables<'restaurant_members'>['role']

export interface StaffContext {
  userId: string
  userEmail: string
  role: MemberRole
  restaurantId: string
  restaurantName: string
}

export async function getStaffContext(): Promise<StaffContext | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('restaurant_members')
    .select('role, restaurant_id, restaurants(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!data) return null

  const restaurant = data.restaurants as { name: string } | null
  return {
    userId: user.id,
    userEmail: user.email ?? '',
    role: data.role,
    restaurantId: data.restaurant_id,
    restaurantName: restaurant?.name ?? '',
  }
}
