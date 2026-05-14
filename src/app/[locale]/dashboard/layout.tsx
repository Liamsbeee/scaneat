import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from './_components/sidebar'

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/${locale}/sign-in`)

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, name, default_locale')
    .order('created_at', { ascending: true })

  const restaurant = restaurants?.[0]
  if (!restaurant) redirect(`/${locale}/onboarding`)

  // Surface the Admin link in the sidebar only if the signed-in user is in
  // platform_admins. RLS lets anyone read their own row in that table, so
  // this is just a select-by-uid lookup with no service role needed.
  const { data: adminRow } = await supabase
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', user.id)
    .maybeSingle()
  const isPlatformAdmin = !!adminRow

  return (
    <div className="flex min-h-screen flex-col bg-bg md:flex-row">
      <Sidebar
        restaurant={restaurant}
        userEmail={user.email!}
        locale={locale}
        isPlatformAdmin={isPlatformAdmin}
      />
      <div className="flex-1">
        <main className="mx-auto max-w-5xl p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
