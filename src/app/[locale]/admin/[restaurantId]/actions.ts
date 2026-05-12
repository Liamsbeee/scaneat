'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

/** Verify the caller is a platform admin. Server actions are independently
 *  callable so we can't trust the route layout — every mutating action must
 *  re-verify before touching another restaurant's data. */
async function requirePlatformAdmin(): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }
  const { data: row } = await supabase
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!row) return { error: 'Forbidden' }
  return {}
}

const VALID_STATUSES = ['trial', 'active', 'expired', 'cancelled'] as const
type Status = (typeof VALID_STATUSES)[number]

export async function setSubscriptionStatus(
  restaurantId: string,
  status: Status,
): Promise<{ error?: string }> {
  const guard = await requirePlatformAdmin()
  if (guard.error) return guard
  if (!VALID_STATUSES.includes(status)) return { error: 'Invalid status' }

  const admin = createAdminClient()
  const { error } = await admin
    .from('restaurants')
    .update({ subscription_status: status })
    .eq('id', restaurantId)
  if (error) return { error: error.message }
  revalidatePath(`/admin/${restaurantId}`, 'page')
  revalidatePath('/admin', 'page')
  return {}
}

const VALID_TIERS = ['basic', 'pro', 'premium'] as const
type Tier = (typeof VALID_TIERS)[number]

export async function setSubscriptionTier(
  restaurantId: string,
  tier: Tier,
): Promise<{ error?: string }> {
  const guard = await requirePlatformAdmin()
  if (guard.error) return guard
  if (!VALID_TIERS.includes(tier)) return { error: 'Invalid tier' }

  const admin = createAdminClient()

  // Resolve the plan id by slug so subscription_plan_id stays in sync.
  const { data: plan } = await admin
    .from('subscription_plans')
    .select('id')
    .eq('slug', tier)
    .maybeSingle()

  const { error } = await admin
    .from('restaurants')
    .update({
      subscription_tier: tier,
      subscription_plan_id: plan?.id ?? null,
    })
    .eq('id', restaurantId)
  if (error) return { error: error.message }
  revalidatePath(`/admin/${restaurantId}`, 'page')
  revalidatePath('/admin', 'page')
  return {}
}

export async function setRestaurantActive(
  restaurantId: string,
  isActive: boolean,
): Promise<{ error?: string }> {
  const guard = await requirePlatformAdmin()
  if (guard.error) return guard

  const admin = createAdminClient()
  const { error } = await admin
    .from('restaurants')
    .update({ is_active: isActive })
    .eq('id', restaurantId)
  if (error) return { error: error.message }
  revalidatePath(`/admin/${restaurantId}`, 'page')
  revalidatePath('/admin', 'page')
  return {}
}

/** Push subscription_expires_at forward by N days. If currently null or in the
 *  past, anchor to now and add N. Useful for granting trial extensions. */
export async function extendSubscriptionExpiry(
  restaurantId: string,
  days: number,
): Promise<{ error?: string }> {
  const guard = await requirePlatformAdmin()
  if (guard.error) return guard
  if (!Number.isFinite(days) || days < 1 || days > 365) {
    return { error: 'Days must be between 1 and 365' }
  }

  const admin = createAdminClient()
  const { data: r } = await admin
    .from('restaurants')
    .select('subscription_expires_at')
    .eq('id', restaurantId)
    .maybeSingle()
  if (!r) return { error: 'Restaurant not found' }

  const base = r.subscription_expires_at && new Date(r.subscription_expires_at) > new Date()
    ? new Date(r.subscription_expires_at)
    : new Date()
  const next = new Date(base.getTime() + days * 24 * 60 * 60 * 1000)

  const { error } = await admin
    .from('restaurants')
    .update({ subscription_expires_at: next.toISOString() })
    .eq('id', restaurantId)
  if (error) return { error: error.message }
  revalidatePath(`/admin/${restaurantId}`, 'page')
  revalidatePath('/admin', 'page')
  return {}
}
