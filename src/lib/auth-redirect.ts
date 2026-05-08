'use server'

import { createClient } from '@/lib/supabase/server'
import { routing } from '@/i18n/routing'

export async function resolveAuthRoute(locale: string = routing.defaultLocale): Promise<string> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return `/${locale}/sign-in`

  const [{ data: admin }, { data: member }] = await Promise.all([
    supabase.from('platform_admins').select('user_id').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('restaurant_members')
      .select('role')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ])

  if (admin) return `/${locale}/admin`
  if (member?.role === 'owner') return `/${locale}/dashboard`
  if (member?.role === 'kitchen') return `/${locale}/kitchen`
  if (member?.role === 'waiter') return `/${locale}/waiter`
  return `/${locale}/onboarding`
}
