'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
export type OrderWithItems = Order & { order_items: OrderItem[] }

function useElapsed(ts: string | null): string {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  if (!ts) return ''
  const mins = Math.floor((Date.now() - new Date(ts).getTime()) / 60_000)
  if (mins < 1) return 'Just now'
  return `Ready ${mins}m ago`
}

interface Props {
  order: OrderWithItems
  onServe: (orderId: string) => void
}

export function ReadyCard({ order, onServe }: Props) {
  const elapsed = useElapsed(order.ready_at)
  const isLate =
    order.ready_at
      ? (Date.now() - new Date(order.ready_at).getTime()) / 60_000 > 5
      : false

  return (
    <div className="rounded-lg border-2 border-success bg-success-subtle p-3">
      <div className="flex items-start justify-between gap-2">
        <span className="text-lg font-bold text-fg">#{order.order_number}</span>
        <span className={`text-xs font-medium ${isLate ? 'text-danger' : 'text-success'}`}>
          {elapsed}
          {isLate && ' ⚠'}
        </span>
      </div>

      <p className="mt-0.5 text-sm text-fg-muted">
        {order.order_items.length} item{order.order_items.length !== 1 ? 's' : ''}
      </p>

      {order.customer_note && (
        <p className="mt-1.5 text-xs text-fg-muted">📝 {order.customer_note}</p>
      )}

      <Button
        size="sm"
        className="mt-3 w-full"
        onClick={() => onServe(order.id)}
      >
        Mark served ✓
      </Button>
    </div>
  )
}
