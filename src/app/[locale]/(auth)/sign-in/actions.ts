'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

/** Form action — bound directly to <form action={...}>. Works with or without
 *  JS hydration: even on a broken/laggy hydration the browser native-submits
 *  FormData as POST to the server action endpoint, the server signs the user
 *  in, sets the cookies via Set-Cookie (Safari respects this), and redirects
 *  to the appropriate role page. */
export async function signInFormAction(formData: FormData): Promise<void> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const locale = String(formData.get('locale') ?? 'fr')

  if (!email || !password) {
    redirect(`/${locale}/sign-in?error=${encodeURIComponent('Missing email or password')}`)
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) {
    redirect(`/${locale}/sign-in?error=${encodeURIComponent(error?.message ?? 'Sign in failed')}`)
  }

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

  let route = `/${locale}/onboarding`
  if (adminRes.data) route = `/${locale}/admin`
  else if (memberRes.data?.role === 'owner')   route = `/${locale}/dashboard`
  else if (memberRes.data?.role === 'kitchen') route = `/${locale}/kitchen`
  else if (memberRes.data?.role === 'waiter')  route = `/${locale}/waiter`

  redirect(route)
}
