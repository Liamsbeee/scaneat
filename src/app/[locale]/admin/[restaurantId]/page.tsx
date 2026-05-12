import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ChefHat, Receipt, TrendingUp, UtensilsCrossed, Users } from 'lucide-react'
import { createAdminClient } from '@/lib/supabase/admin'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ActionsPanel } from './_actions-panel'

const STATUS_VARIANT: Record<string, 'success' | 'info' | 'warning' | 'danger' | 'default'> = {
  active:    'success',
  trial:     'info',
  expired:   'danger',
  cancelled: 'warning',
}

export default async function AdminRestaurantPage({
  params,
}: {
  params: Promise<{ locale: string; restaurantId: string }>
}) {
  const { locale, restaurantId } = await params
  const admin = createAdminClient()

  const now = new Date()
  const startOfMonthISO = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

  const [
    restaurantRes,
    tablesRes,
    itemsRes,
    membersRes,
    ordersMtdRes,
    recentOrdersRes,
  ] = await Promise.all([
    admin
      .from('restaurants')
      .select('id, name, slug, logo_url, default_locale, currency, subscription_status, subscription_tier, subscription_plan_id, subscription_expires_at, is_active, created_at, updated_at, owner_id')
      .eq('id', restaurantId)
      .maybeSingle(),
    admin.from('tables').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId),
    admin.from('menu_items').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId),
    admin.from('restaurant_members').select('id, role, user_id').eq('restaurant_id', restaurantId),
    admin
      .from('orders')
      .select('status, total_amount')
      .eq('restaurant_id', restaurantId)
      .gte('created_at', startOfMonthISO),
    admin
      .from('orders')
      .select('id, order_number, status, total_amount, created_at, tables(label, table_number)')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  const restaurant = restaurantRes.data
  if (!restaurant) notFound()

  const tableCount = tablesRes.count ?? 0
  const itemCount = itemsRes.count ?? 0
  const members = membersRes.data ?? []
  const ordersMtd = ordersMtdRes.data ?? []
  const recentOrders = recentOrdersRes.data ?? []

  const monthOrderCount = ordersMtd.length
  const monthRevenue = ordersMtd
    .filter(o => o.status === 'served')
    .reduce((sum, o) => sum + Number(o.total_amount), 0)

  // Owner email — look up via auth.admin since restaurant_members is roles-only.
  const { data: ownerData } = await admin.auth.admin.getUserById(restaurant.owner_id)
  const ownerEmail = ownerData?.user?.email ?? null

  const expiresAt = restaurant.subscription_expires_at
    ? new Date(restaurant.subscription_expires_at)
    : null
  const daysUntilExpiry = expiresAt
    ? Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null
  const variant = STATUS_VARIANT[restaurant.subscription_status] ?? 'default'

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/${locale}/admin`}
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-fg-muted hover:text-fg"
        >
          <ArrowLeft className="h-4 w-4" /> All restaurants
        </Link>
        <PageHeader
          title={restaurant.name}
          description={ownerEmail ? `Owner: ${ownerEmail}` : 'Owner email unavailable'}
          actions={
            <div className="flex flex-col items-end gap-1 text-end">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Badge variant={variant}>{restaurant.subscription_status}</Badge>
                <span className="text-sm font-medium capitalize text-fg-muted">
                  {restaurant.subscription_tier}
                </span>
                {!restaurant.is_active && (
                  <span className="rounded-full bg-danger-subtle px-1.5 py-0.5 text-[10px] font-bold uppercase text-danger">
                    Suspended
                  </span>
                )}
              </div>
              {daysUntilExpiry !== null && (
                <p className={`text-xs ${daysUntilExpiry < 0 ? 'text-danger' : daysUntilExpiry < 7 ? 'text-warning' : 'text-fg-muted'}`}>
                  {daysUntilExpiry < 0
                    ? `Expired ${Math.abs(daysUntilExpiry)} day${Math.abs(daysUntilExpiry) !== 1 ? 's' : ''} ago`
                    : `${daysUntilExpiry} day${daysUntilExpiry !== 1 ? 's' : ''} until expiry`}
                </p>
              )}
            </div>
          }
        />
      </div>

      <Card>
        <CardContent className="p-4">
          <ActionsPanel
            restaurantId={restaurant.id}
            currentStatus={restaurant.subscription_status}
            currentTier={restaurant.subscription_tier}
            isActive={restaurant.is_active}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tables" value={tableCount} icon={ChefHat} />
        <StatCard label="Menu items" value={itemCount} icon={UtensilsCrossed} />
        <StatCard label="Orders MTD" value={monthOrderCount} icon={Receipt} />
        <StatCard label="Revenue MTD" value={`${monthRevenue.toLocaleString('fr-FR')} ${restaurant.currency}`} icon={TrendingUp} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent orders */}
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <div className="border-b border-border px-4 py-3">
              <p className="text-sm font-semibold text-fg">Recent orders</p>
            </div>
            <div className="divide-y divide-border">
              {recentOrders.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-fg-muted">No orders yet.</p>
              ) : (
                recentOrders.map((o) => {
                  const tbl = o.tables as { label: string | null; table_number: number } | null
                  return (
                    <div key={o.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-medium text-fg nums">
                          #{String(o.order_number).padStart(3, '0')}
                          {tbl && (
                            <span className="ms-2 text-xs text-fg-muted">
                              · {tbl.label} {tbl.table_number}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-fg-muted">
                          {new Date(o.created_at).toLocaleString('fr-MA')}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge variant={o.status === 'served' ? 'success' : o.status === 'cancelled' ? 'danger' : 'info'}>
                          {o.status}
                        </Badge>
                        <span className="nums text-fg">
                          {Number(o.total_amount).toLocaleString('fr-FR')} {restaurant.currency}
                        </span>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Staff */}
        <Card>
          <CardContent className="p-0">
            <div className="border-b border-border px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-fg">
                <Users className="h-4 w-4" /> Staff ({members.length})
              </p>
            </div>
            <div className="divide-y divide-border">
              {members.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-fg-muted">No staff yet.</p>
              ) : (
                members.map((m) => (
                  <div key={m.id} className="px-4 py-3 text-sm">
                    <span className="font-medium capitalize text-fg">{m.role}</span>
                    <p className="truncate font-mono text-[11px] text-fg-muted">{m.user_id}</p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
