'use server'

import webpush from 'web-push'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'

webpush.setVapidDetails(
  process.env.VAPID_CONTACT_EMAIL!,
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!,
)

function serviceRole() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function saveSubscription(
  restaurantId: string,
  role: string,
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
): Promise<{ error?: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // Verify the caller belongs to this restaurant
  const { data: myRestaurantIds } = await supabase.rpc('get_my_restaurant_ids')
  if (!myRestaurantIds?.includes(restaurantId)) return { error: 'Forbidden' }

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      {
        user_id: user.id,
        restaurant_id: restaurantId,
        role,
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth_key: sub.keys.auth,
      },
      { onConflict: 'endpoint' },
    )
  if (error) return { error: error.message }
  return {}
}

export async function removeSubscription(endpoint: string): Promise<{ error?: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', endpoint)
    .eq('user_id', user.id)
  if (error) return { error: error.message }
  return {}
}

export async function sendPushNotification(
  restaurantId: string,
  payload: { title: string; body: string; url: string },
  role = 'kitchen',
): Promise<void> {
  const admin = serviceRole()
  const { data: subs } = await admin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth_key')
    .eq('restaurant_id', restaurantId)
    .eq('role', role)

  if (!subs || subs.length === 0) return

  await Promise.allSettled(
    subs.map(async sub => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
          JSON.stringify(payload),
        )
      } catch (err: unknown) {
        if (
          err &&
          typeof err === 'object' &&
          'statusCode' in err &&
          (err as { statusCode: number }).statusCode === 410
        ) {
          await admin.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
        }
      }
    }),
  )
}
