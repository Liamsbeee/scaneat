'use server'

import { createClient } from '@/lib/supabase/server'

interface SignInInput {
  email: string
  password: string
  locale: string
}

interface SignInResult {
  error?: string
  route?: string
}

/** Server-side sign-in. Calling supabase.auth.signInWithPassword() on the
 *  server lets the SSR cookie adapter set the session via Set-Cookie response
 *  headers, which Safari (and iPad Safari especially) honors reliably.
 *  The previous client-only path wrote cookies via document.cookie, which
 *  Safari's ITP intermittently dropped — causing the post-signin redirect
 *  to bounce back to /sign-in. */
export async function signInAction(input: SignInInput): Promise<SignInResult> {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  })
  if (error) return { error: error.message }
  if (!data.user) return { error: 'Sign in failed' }

  const userId = data.user.id
  const [adminRes, memberRes] = await Promise.all([
    supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
    supabase
      .from('restaurant_members')
      .select('role')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ])

  const locale = input.locale
  if (adminRes.data) return { route: `/${locale}/admin` }
  if (memberRes.data?.role === 'owner')   return { route: `/${locale}/dashboard` }
  if (memberRes.data?.role === 'kitchen') return { route: `/${locale}/kitchen` }
  if (memberRes.data?.role === 'waiter')  return { route: `/${locale}/waiter` }
  return { route: `/${locale}/onboarding` }
}
