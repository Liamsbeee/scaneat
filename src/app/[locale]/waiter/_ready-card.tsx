'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
export type OrderWithItems = Order & {
  order_items: OrderItem[]
  tables: { label: string | null; table_number: number } | null
}

function useElapsedMins(ts: string | null): number | null {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(tick => tick + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  if (!ts) return null
  return Math.floor((Date.now() - new Date(ts).getTime()) / 60_000)
}

interface Props {
  order: OrderWithItems
  onServe: (orderId: string) => void
}

export function ReadyCard({ order, onServe }: Props) {
  const t = useTranslations('waiter')
  const elapsedMins = useElapsedMins(order.ready_at)

  const elapsed =
    elapsedMins === null
      ? ''
      : elapsedMins < 1
        ? t('elapsed.justNow')
        : t('elapsed.readyMinutesAgo', { n: elapsedMins })

  const isLate = elapsedMins !== null && elapsedMins > 5
  const itemCount = order.order_items.length

  return (
    <div className="rounded-lg border-2 border-success bg-success-subtle p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-fg">#{order.order_number}</span>
          {order.tables && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-white">
              {order.tables.label} {order.tables.table_number}
            </span>
          )}
        </div>
        <span
          className={`shrink-0 text-xs font-medium ${isLate ? 'text-danger' : 'text-success'}`}
          suppressHydrationWarning
        >
          {elapsed}{isLate && ' ⚠'}
        </span>
      </div>

      <p className="mt-0.5 text-sm text-fg-muted">
        {itemCount} {itemCount !== 1 ? t('items') : t('item')}
      </p>

      {order.customer_note && (
        <p className="mt-1.5 text-xs text-fg-muted">📝 {order.customer_note}</p>
      )}

      <Button
        size="sm"
        className="mt-3 w-full"
        onClick={() => onServe(order.id)}
      >
        {t('actions.markServed')} ✓
      </Button>
    </div>
  )
}
