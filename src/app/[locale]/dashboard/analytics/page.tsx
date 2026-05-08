import { redirect } from 'next/navigation'
import { TrendingUp, ShoppingBag, Receipt } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PeriodSelector } from './_period-selector'
import { RevenueChart } from './_revenue-chart'
import { HourlyChart } from './_hourly-chart'
import { TopItems } from './_top-items'

interface AnalyticsData {
  summary: {
    total_orders: number
    total_revenue: number
    avg_order_value: number
  }
  daily: Array<{ date: string; revenue: number; orders: number }>
  top_items: Array<{ name: Record<string, string>; qty: number; revenue: number }>
  hourly: Array<{ hour: number; orders: number }>
}

const VALID_DAYS = [7, 30, 90]

export default async function AnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ days?: string }>
}) {
  const { locale } = await params
  const rawDays = Number((await searchParams).days)
  const days = VALID_DAYS.includes(rawDays) ? rawDays : 30

  const supabase = await createClient()

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, currency, default_locale')
    .limit(1)

  const restaurant = restaurants?.[0]
  if (!restaurant) redirect(`/${locale}/onboarding`)

  const { data: raw, error } = await supabase.rpc('get_restaurant_analytics', {
    p_restaurant_id: restaurant.id,
    p_days: days,
  })

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics" description="Business insights from your order history." />
        <p className="text-sm text-danger">{error.message}</p>
      </div>
    )
  }

  const analytics = raw as unknown as AnalyticsData
  const { summary, daily, top_items, hourly } = analytics
  const currency = restaurant.currency ?? 'MAD'
  const displayLocale = restaurant.default_locale ?? locale

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Analytics"
          description="Business insights from your order history."
        />
        <PeriodSelector current={days} />
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Orders"
          value={summary.total_orders}
          icon={ShoppingBag}
        />
        <StatCard
          label={`Revenue (${currency})`}
          value={summary.total_revenue.toFixed(0)}
          icon={TrendingUp}
        />
        <StatCard
          label={`Avg order (${currency})`}
          value={summary.avg_order_value.toFixed(0)}
          icon={Receipt}
        />
      </div>

      {/* Revenue chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenue by day</CardTitle>
        </CardHeader>
        <CardContent>
          <RevenueChart data={daily} currency={currency} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Top items */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top items</CardTitle>
          </CardHeader>
          <CardContent>
            <TopItems items={top_items} locale={displayLocale} currency={currency} />
          </CardContent>
        </Card>

        {/* Hourly distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Busiest hours</CardTitle>
          </CardHeader>
          <CardContent>
            <HourlyChart data={hourly} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
