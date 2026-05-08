'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
export type OrderWithItems = Order & {
  order_items: OrderItem[]
  tables: { label: string | null; table_number: number } | null
}

const STATUS_ACTIONS: Record<string, { label: string; next: string } | null> = {
  pending:      { label: 'Acknowledge',     next: 'acknowledged' },
  acknowledged: { label: 'Start preparing', next: 'preparing' },
  preparing:    { label: 'Mark ready',      next: 'ready' },
  ready:        null,
}

const STATUS_COLORS: Record<string, string> = {
  pending:      'border-warning bg-warning-subtle',
  acknowledged: 'border-border bg-surface',
  preparing:    'border-accent bg-accent-subtle',
  ready:        'border-success bg-success-subtle',
}

function useElapsed(createdAt: string): string {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60_000)
  if (mins < 1) return 'Just now'
  return `${mins}m ago`
}

function isWarning(order: OrderWithItems): boolean {
  const mins = (Date.now() - new Date(order.created_at).getTime()) / 60_000
  if (order.status === 'pending' && mins > 5) return true
  if (order.status === 'preparing' && mins > 15) return true
  return false
}

interface Props {
  order: OrderWithItems
  onAction: (orderId: string, newStatus: string) => void
  locale: string
}

export function OrderCard({ order, onAction, locale }: Props) {
  const elapsed = useElapsed(order.created_at)
  const action = STATUS_ACTIONS[order.status]
  const warn = isWarning(order)

  const itemNames = order.order_items.map(item => {
    const nameField = item.name
    const name =
      typeof nameField === 'object' && nameField !== null
        ? ((nameField as Record<string, string>)[locale] ??
           Object.values(nameField as Record<string, string>)[0] ??
           'Item')
        : String(nameField)
    return `${item.quantity}× ${name}`
  })

  return (
    <div
      className={`rounded-lg border-2 p-3 transition-all ${STATUS_COLORS[order.status] ?? 'border-border bg-surface'}`}
    >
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
          className={`shrink-0 text-xs font-medium ${warn ? 'text-danger' : 'text-fg-muted'}`}
          suppressHydrationWarning
        >
          {elapsed}{warn && ' ⚠'}
        </span>
      </div>

      <ul className="mt-2 space-y-0.5 text-sm text-fg">
        {itemNames.map((name, i) => (
          <li key={i} className="truncate">• {name}</li>
        ))}
      </ul>

      {order.customer_note && (
        <p className="mt-2 rounded bg-bg px-2 py-1 text-xs text-fg-muted">
          📝 {order.customer_note}
        </p>
      )}

      <div className="mt-3">
        {action ? (
          <Button
            size="sm"
            className="w-full"
            onClick={() => onAction(order.id, action.next)}
          >
            {action.label} →
          </Button>
        ) : (
          <p className="text-center text-xs text-fg-muted">Waiting for waiter…</p>
        )}
      </div>
    </div>
  )
}
