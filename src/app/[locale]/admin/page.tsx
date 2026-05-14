import Link from 'next/link'
import { ChevronRight, Store, BadgeCheck, Hourglass, Receipt, TrendingUp } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import { Badge } from '@/components/ui/badge'

const STATUS_VARIANT: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'default'> = {
  active:    'success',
  trial:     'info',
  expired:   'danger',
  cancelled: 'warning',
}

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const admin = createAdminClient()
  const now = new Date()
  const startOfMonthISO = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

  // Pull everything in parallel: restaurants + plans (for MRR) + month order counts grouped by restaurant.
  const [restaurantsRes, plansRes, monthOrdersRes] = await Promise.all([
    admin
      .from('restaurants')
      .select('id, name, subscription_status, subscription_tier, subscription_plan_id, subscription_expires_at, is_active, created_at')
      .order('created_at', { ascending: false }),
    admin.from('subscription_plans').select('id, slug, monthly_price_mad'),
    admin
      .from('orders')
      .select('restaurant_id, status, total_amount')
      .gte('created_at', startOfMonthISO),
  ])

  const restaurants = restaurantsRes.data ?? []
  const plans = plansRes.data ?? []
  const monthOrders = monthOrdersRes.data ?? []

  // MRR = sum of monthly_price for restaurants with subscription_status='active'.
  // We look up the price by tier slug as a fallback since subscription_plan_id can be null.
  const priceBySlug = new Map(plans.map(p => [p.slug, Number(p.monthly_price_mad)]))
  const priceById = new Map(plans.map(p => [p.id, Number(p.monthly_price_mad)]))
  const mrr = restaurants
    .filter(r => r.subscription_status === 'active' && r.is_active)
    .reduce((sum, r) => {
      const price =
        (r.subscription_plan_id ? priceById.get(r.subscription_plan_id) : undefined) ??
        priceBySlug.get(r.subscription_tier) ??
        0
      return sum + price
    }, 0)

  // Group month orders by restaurant_id for the table column.
  const monthOrderCountByRestaurant = new Map<string, number>()
  const monthRevenueByRestaurant = new Map<string, number>()
  for (const o of monthOrders) {
    if (!o.restaurant_id) continue
    monthOrderCountByRestaurant.set(
      o.restaurant_id,
      (monthOrderCountByRestaurant.get(o.restaurant_id) ?? 0) + 1,
    )
    if (o.status === 'served') {
      monthRevenueByRestaurant.set(
        o.restaurant_id,
        (monthRevenueByRestaurant.get(o.restaurant_id) ?? 0) + Number(o.total_amount),
      )
    }
  }
  const totalMonthOrders = monthOrders.length

  const activeCount = restaurants.filter(r => r.subscription_status === 'active' && r.is_active).length
  const trialCount = restaurants.filter(r => r.subscription_status === 'trial' && r.is_active).length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform"
        description={`${restaurants.length} restaurant${restaurants.length !== 1 ? 's' : ''} on ScanEat`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active" value={activeCount} icon={BadgeCheck} />
        <StatCard label="Trialing" value={trialCount} icon={Hourglass} />
        <StatCard label="Orders this month" value={totalMonthOrders} icon={Receipt} />
        <StatCard label="MRR (MAD)" value={mrr.toLocaleString('fr-FR')} icon={TrendingUp} />
      </div>

      {/* Desktop: dense table */}
      <div className="hidden overflow-hidden rounded-md border border-border bg-surface md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-bg">
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Restaurant</th>
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Plan</th>
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Status</th>
              <th className="px-4 py-3 text-end font-medium text-fg-muted">Orders MTD</th>
              <th className="px-4 py-3 text-end font-medium text-fg-muted">Revenue MTD</th>
              <th className="px-4 py-3 text-start font-medium text-fg-muted">Created</th>
              <th className="w-10 px-2" />
            </tr>
          </thead>
          <tbody>
            {restaurants.map((r) => {
              const status = r.subscription_status
              const tier = r.subscription_tier
              const variant = STATUS_VARIANT[status] ?? 'default'
              const orderCount = monthOrderCountByRestaurant.get(r.id) ?? 0
              const revenue = monthRevenueByRestaurant.get(r.id) ?? 0
              const isSuspended = !r.is_active
              return (
                <tr
                  key={r.id}
                  className="border-b border-border transition-colors last:border-0 hover:bg-bg/50"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-fg-muted" />
                      <Link
                        href={`/${locale}/admin/${r.id}`}
                        className="font-medium text-fg hover:text-accent"
                      >
                        {r.name}
                      </Link>
                      {isSuspended && (
                        <span className="rounded-full bg-danger-subtle px-1.5 py-0.5 text-[10px] font-bold uppercase text-danger">
                          Suspended
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize text-fg-muted">{tier}</td>
                  <td className="px-4 py-3">
                    <Badge variant={variant}>{status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-end nums text-fg-muted">{orderCount}</td>
                  <td className="px-4 py-3 text-end nums text-fg-muted">
                    {revenue > 0 ? `${revenue.toLocaleString('fr-FR')} MAD` : '—'}
                  </td>
                  <td className="px-4 py-3 text-fg-muted">
                    {new Date(r.created_at).toLocaleDateString('fr-MA')}
                  </td>
                  <td className="px-2 py-3 text-end">
                    <Link
                      href={`/${locale}/admin/${r.id}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-fg-muted hover:bg-bg hover:text-fg"
                      aria-label="View details"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              )
            })}
            {!restaurants.length && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-fg-muted">
                  No restaurants yet. First restaurant to sign up will appear here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile: stacked cards */}
      <div className="space-y-3 md:hidden">
        {restaurants.map((r) => {
          const status = r.subscription_status
          const tier = r.subscription_tier
          const variant = STATUS_VARIANT[status] ?? 'default'
          const orderCount = monthOrderCountByRestaurant.get(r.id) ?? 0
          const revenue = monthRevenueByRestaurant.get(r.id) ?? 0
          const isSuspended = !r.is_active
          return (
            <Link
              key={r.id}
              href={`/${locale}/admin/${r.id}`}
              className="block rounded-md border border-border bg-surface p-4 transition-colors active:bg-bg/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Store className="h-4 w-4 shrink-0 text-fg-muted" />
                  <p className="truncate font-medium text-fg">{r.name}</p>
                  {isSuspended && (
                    <span className="rounded-full bg-danger-subtle px-1.5 py-0.5 text-[10px] font-bold uppercase text-danger">
                      Suspended
                    </span>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-fg-muted" />
              </div>

              <div className="mt-2 flex items-center gap-2">
                <Badge variant={variant}>{status}</Badge>
                <span className="text-xs capitalize text-fg-muted">{tier}</span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-3 border-t border-border pt-3 text-xs">
                <div>
                  <p className="font-medium uppercase tracking-wide text-fg-muted">Orders MTD</p>
                  <p className="mt-0.5 font-semibold text-fg nums">{orderCount}</p>
                </div>
                <div>
                  <p className="font-medium uppercase tracking-wide text-fg-muted">Revenue MTD</p>
                  <p className="mt-0.5 font-semibold text-fg nums">
                    {revenue > 0 ? `${revenue.toLocaleString('fr-FR')} MAD` : '—'}
                  </p>
                </div>
                <div>
                  <p className="font-medium uppercase tracking-wide text-fg-muted">Created</p>
                  <p className="mt-0.5 font-semibold text-fg">
                    {new Date(r.created_at).toLocaleDateString('fr-MA')}
                  </p>
                </div>
              </div>
            </Link>
          )
        })}
        {!restaurants.length && (
          <div className="rounded-md border border-border bg-surface px-4 py-8 text-center text-sm text-fg-muted">
            No restaurants yet. First restaurant to sign up will appear here.
          </div>
        )}
      </div>
    </div>
  )
}
