import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Card, CardContent } from '@/components/ui/card'
import { SignOutButton } from './_sign-out-button'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, name, subscription_tier, subscription_status, created_at')
    .order('created_at', { ascending: false })

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold text-fg">
            Scan<span className="text-accent">Eat</span>
          </span>
          <div className="flex items-center gap-3">
            <span className="text-sm text-fg-muted">{user?.email}</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 p-6">
        <PageHeader
          title="Dashboard"
          description="Your restaurants — owner controls and analytics arrive in Phase 2."
        />

        {restaurants && restaurants.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {restaurants.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-5 space-y-2">
                  <p className="text-lg font-semibold text-fg">{r.name}</p>
                  <p className="text-sm text-fg-muted capitalize">
                    {r.subscription_tier} · {r.subscription_status}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-fg-muted">No restaurants yet.</p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
