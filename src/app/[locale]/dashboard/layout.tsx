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

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar restaurant={restaurant} userEmail={user.email!} locale={locale} />
      <div className="flex-1">
        <main className="mx-auto max-w-5xl p-6">{children}</main>
      </div>
    </div>
  )
}
