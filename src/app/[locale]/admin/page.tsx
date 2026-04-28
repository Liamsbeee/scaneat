import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Badge } from '@/components/ui/badge'

export default async function AdminPage() {
  const supabase = await createClient()

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, name, subscription_status, subscription_tier, created_at')
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Restaurants"
        description={`${restaurants?.length ?? 0} total`}
      />

      <div className="rounded-md border border-border bg-surface overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-bg">
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Name</th>
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Plan</th>
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Status</th>
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Created</th>
            </tr>
          </thead>
          <tbody>
            {restaurants?.map((r) => (
              <tr key={r.id} className="border-b border-border last:border-0 hover:bg-bg/50 transition-colors">
                <td className="px-4 py-3 font-medium text-fg">{r.name}</td>
                <td className="px-4 py-3 text-fg-muted capitalize">{r.subscription_tier as string}</td>
                <td className="px-4 py-3">
                  <Badge
                    variant={
                      (r.subscription_status as string) === 'active'  ? 'success' :
                      (r.subscription_status as string) === 'trial'   ? 'info'    :
                      (r.subscription_status as string) === 'expired' ? 'danger'  : 'default'
                    }
                  >
                    {r.subscription_status as string}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-fg-muted">
                  {new Date(r.created_at).toLocaleDateString('fr-MA')}
                </td>
              </tr>
            ))}
            {!restaurants?.length && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-fg-muted">
                  No restaurants yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
