import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { OrderFilters } from './_filters'
import { OrdersTable } from './_orders-table'
import { listOrders, type OrderStatus, type OrderPeriod } from './actions'

const VALID_STATUS: OrderStatus[] = ['all', 'active', 'completed', 'cancelled']
const VALID_PERIOD: OrderPeriod[] = ['today', '7', '30']

export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ status?: string; period?: string; page?: string }>
}) {
  const { locale } = await params
  const sp = await searchParams

  const status: OrderStatus = VALID_STATUS.includes(sp.status as OrderStatus)
    ? (sp.status as OrderStatus)
    : 'all'
  const period: OrderPeriod = VALID_PERIOD.includes(sp.period as OrderPeriod)
    ? (sp.period as OrderPeriod)
    : '30'
  const page = Math.max(1, Number(sp.page) || 1)

  const supabase = await createClient()
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, currency, default_locale')
    .limit(1)

  const restaurant = restaurants?.[0]
  if (!restaurant) redirect(`/${locale}/onboarding`)

  const { orders, total, pageCount } = await listOrders({
    restaurantId: restaurant.id,
    status,
    period,
    page,
  })

  const currency = restaurant.currency ?? 'MAD'
  const displayLocale = restaurant.default_locale ?? locale

  const makePageUrl = (p: number) => {
    const params = new URLSearchParams({ status, period, page: String(p) })
    return `/${locale}/dashboard/orders?${params.toString()}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Orders"
          description="Browse and review your order history."
        />
        <OrderFilters status={status} period={period} />
      </div>

      <OrdersTable orders={orders} locale={displayLocale} currency={currency} />

      {pageCount > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-fg-muted">
            Page {page} of {pageCount} · {total} orders
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={makePageUrl(page - 1)}
                className="rounded-md border border-border px-3 py-1.5 text-fg-muted transition-colors hover:text-fg"
              >
                Previous
              </Link>
            )}
            {page < pageCount && (
              <Link
                href={makePageUrl(page + 1)}
                className="rounded-md border border-border px-3 py-1.5 text-fg-muted transition-colors hover:text-fg"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
