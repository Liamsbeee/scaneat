'use client'

import { useRouter, usePathname } from 'next/navigation'
import type { OrderStatus, OrderPeriod } from './actions'

const STATUS_TABS: { label: string; value: OrderStatus }[] = [
  { label: 'All',       value: 'all' },
  { label: 'Active',    value: 'active' },
  { label: 'Completed', value: 'completed' },
  { label: 'Cancelled', value: 'cancelled' },
]

const PERIOD_OPTIONS: { label: string; value: OrderPeriod }[] = [
  { label: 'Today',   value: 'today' },
  { label: '7 days',  value: '7' },
  { label: '30 days', value: '30' },
]

interface Props {
  status: OrderStatus
  period: OrderPeriod
}

export function OrderFilters({ status, period }: Props) {
  const router = useRouter()
  const pathname = usePathname()

  function update(key: 'status' | 'period', value: string) {
    const params = new URLSearchParams({
      status: key === 'status' ? value : status,
      period: key === 'period' ? value : period,
      page: '1',
    })
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex gap-1 rounded-md border border-border bg-surface p-1">
        {STATUS_TABS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => update('status', value)}
            className={[
              'rounded-xs px-3 py-1.5 text-sm font-medium transition-colors',
              status === value
                ? 'bg-accent text-white'
                : 'text-fg-muted hover:text-fg',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex gap-1 rounded-md border border-border bg-surface p-1">
        {PERIOD_OPTIONS.map(({ label, value }) => (
          <button
            key={value}
            onClick={() => update('period', value)}
            className={[
              'rounded-xs px-3 py-1.5 text-sm font-medium transition-colors',
              period === value
                ? 'bg-accent text-white'
                : 'text-fg-muted hover:text-fg',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
