import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { UtensilsCrossed, Users, ChefHat, Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { LiveCounters } from './_live-counters'

export default async function DashboardOverview({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('dashboard.overview')
  const supabase = await createClient()

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id')
    .limit(1)
  const restaurantId = restaurants?.[0]?.id

  const [items, staff, tables, pendingOrders, openRequests] = restaurantId
    ? await Promise.all([
        supabase.from('menu_items').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId),
        supabase.from('restaurant_members').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId),
        supabase.from('tables').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId),
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId).eq('status', 'pending'),
        supabase.from('service_requests').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId).in('status', ['open', 'acknowledged']),
      ])
    : [{ count: 0 }, { count: 0 }, { count: 0 }, { count: 0 }, { count: 0 }]

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('description')} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('menuItems')} value={items.count ?? 0} icon={UtensilsCrossed} />
        <StatCard label={t('staff')}     value={staff.count ?? 0} icon={Users} />
        <StatCard label={t('tables')}    value={tables.count ?? 0} icon={ChefHat} />
      </div>

      {restaurantId && (
        <>
          <p className="text-sm font-semibold text-fg">{t('liveActivity')}</p>
          <LiveCounters
            restaurantId={restaurantId}
            initialPending={pendingOrders.count ?? 0}
            initialOpenRequests={openRequests.count ?? 0}
          />
        </>
      )}

      <Card>
        <CardContent className="flex flex-wrap gap-3 p-5">
          <Button asChild variant="primary">
            <Link href={`/${locale}/dashboard/menu`}>
              <Plus className="h-4 w-4" /> {t('manageMenu')}
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/${locale}/dashboard/staff`}>{t('inviteStaff')}</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/${locale}/dashboard/settings`}>{t('restaurantSettings')}</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
