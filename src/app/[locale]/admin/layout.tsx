import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/${locale}/sign-in`)
  }

  const { data: adminRow } = await supabase
    .from('platform_admins')
    .select('user_id')
    .eq('user_id', user.id)
    .single()

  if (!adminRow) {
    redirect(`/${locale}/dashboard`)
  }

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold text-fg">
            Scan<span className="text-accent">Eat</span>
          </span>
          <span className="text-sm text-fg-muted">/</span>
          <span className="text-sm font-medium text-fg">Platform Admin</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6">{children}</main>
    </div>
  )
}
