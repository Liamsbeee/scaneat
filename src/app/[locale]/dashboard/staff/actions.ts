'use server'

import { createClient as createServerClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { revalidatePath } from 'next/cache'
import { inviteSchema, type InviteValues } from '@/lib/validations/staff'

export async function inviteStaff(restaurantId: string, values: InviteValues) {
  const parsed = inviteSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: restaurantId })
  if (!isOwner) return { error: 'Forbidden' }

  // Persist the invite (uniqueness on (restaurant_id, email))
  const { error: insertErr } = await supabase
    .from('restaurant_invites')
    .insert({
      restaurant_id: restaurantId,
      email:         parsed.data.email,
      role:          parsed.data.role,
      invited_by:    user.id,
    })
  if (insertErr) {
    if (insertErr.code === '23505') return { error: 'This email already has a pending invite.' }
    return { error: insertErr.message }
  }

  // Send magic-link via the admin API
  const admin = createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
  const { error: inviteErr } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback?next=/fr/${parsed.data.role}`,
  })
  // If the user already exists, the invite row remains and the trigger fires on their next sign-in if they sign up via another path.
  // We swallow that specific error so the invite still gets stored.
  if (inviteErr && !/already.*registered/i.test(inviteErr.message)) {
    return { error: inviteErr.message }
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function removeMember(memberId: string) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Look up the member's restaurant_id so we can authorize
  const { data: member } = await supabase
    .from('restaurant_members')
    .select('restaurant_id, role')
    .eq('id', memberId)
    .maybeSingle()

  if (!member) return { error: 'Member not found' }
  if (member.role === 'owner') return { error: "Can't remove the owner" }

  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: member.restaurant_id })
  if (!isOwner) return { error: 'Forbidden' }

  const { error } = await supabase.from('restaurant_members').delete().eq('id', memberId)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function cancelInvite(inviteId: string) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { data: invite } = await supabase
    .from('restaurant_invites')
    .select('restaurant_id')
    .eq('id', inviteId)
    .maybeSingle()
  if (!invite) return { error: 'Invite not found' }

  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: invite.restaurant_id })
  if (!isOwner) return { error: 'Forbidden' }

  const { error } = await supabase.from('restaurant_invites').delete().eq('id', inviteId)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}
