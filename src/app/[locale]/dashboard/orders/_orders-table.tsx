'use client'

import React, { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { OrderRow } from './actions'
import { ReprintButton } from './_reprint-button'

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending:      { label: 'Pending',    className: 'bg-warning-subtle text-warning' },
  acknowledged: { label: 'In kitchen', className: 'bg-info-subtle text-info' },
  ready:        { label: 'Ready',      className: 'bg-success-subtle text-success' },
  served:       { label: 'Served',     className: 'border border-border bg-bg text-fg-muted' },
  cancelled:    { label: 'Cancelled',  className: 'bg-danger-subtle text-danger' },
}

function fmt(iso: string, type: 'date' | 'time', locale: string) {
  const d = new Date(iso)
  return type === 'date'
    ? d.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    : d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}

function localeName(name: Record<string, string> | null | undefined, locale: string): string {
  if (!name || typeof name !== 'object') return '—'
  return name[locale] ?? name['fr'] ?? Object.values(name)[0] ?? '—'
}

interface Props {
  orders: OrderRow[]
  locale: string
  currency: string
}

export function OrdersTable({ orders, locale, currency }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  function toggle(id: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  if (orders.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface py-16 text-center text-sm text-fg-muted">
        No orders found for the selected filters.
      </div>
    )
  }

  return (
    <>
    {/* Desktop: dense table */}
    <div className="hidden overflow-hidden rounded-lg border border-border md:block">
      <table className="w-full text-sm">
        <thead className="border-b border-border bg-surface">
          <tr>
            <th className="w-8 px-3 py-3" />
            <th className="px-3 py-3 text-start text-xs font-medium uppercase tracking-wide text-fg-muted">#</th>
            <th className="px-3 py-3 text-start text-xs font-medium uppercase tracking-wide text-fg-muted">Table</th>
            <th className="px-3 py-3 text-start text-xs font-medium uppercase tracking-wide text-fg-muted">Placed</th>
            <th className="px-3 py-3 text-start text-xs font-medium uppercase tracking-wide text-fg-muted">Items</th>
            <th className="px-3 py-3 text-end text-xs font-medium uppercase tracking-wide text-fg-muted">Total</th>
            <th className="px-3 py-3 text-start text-xs font-medium uppercase tracking-wide text-fg-muted">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-bg">
          {orders.map(order => {
            const isOpen = expanded.has(order.id)
            const badge = STATUS_BADGE[order.status] ?? { label: order.status, className: 'bg-surface text-fg-muted' }

            return (
              <React.Fragment key={order.id}>
                <tr
                  onClick={() => toggle(order.id)}
                  className="cursor-pointer transition-colors hover:bg-surface"
                >
                  <td className="px-3 py-3 text-fg-muted">
                    {isOpen
                      ? <ChevronDown className="h-4 w-4" />
                      : <ChevronRight className="h-4 w-4" />
                    }
                  </td>
                  <td className="px-3 py-3 font-medium text-fg">#{order.order_number}</td>
                  <td className="px-3 py-3">
                    {order.tables
                      ? (
                          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-white">
                            {order.tables.label} {order.tables.table_number}
                          </span>
                        )
                      : <span className="text-fg-muted">—</span>
                    }
                  </td>
                  <td className="px-3 py-3 text-fg-muted">
                    {fmt(order.created_at, 'date', locale)}
                    <span className="ms-1.5 text-xs">{fmt(order.created_at, 'time', locale)}</span>
                  </td>
                  <td className="px-3 py-3 text-fg-muted">{order.order_items.length}</td>
                  <td className="px-3 py-3 text-end font-medium text-fg">
                    {order.total_amount.toFixed(2)} {currency}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${badge.className}`}>
                      {badge.label}
                    </span>
                  </td>
                </tr>

                {isOpen && (
                  <tr>
                    <td colSpan={7} className="bg-surface px-6 pb-4 pt-2">
                      <div className="space-y-1.5">
                        {order.order_items.map(item => (
                          <div key={item.id} className="flex items-baseline justify-between text-sm">
                            <span className="text-fg">
                              {item.quantity}× {localeName(item.name, locale)}
                              {item.note && (
                                <span className="ms-2 text-xs italic text-fg-muted">
                                  &ldquo;{item.note}&rdquo;
                                </span>
                              )}
                            </span>
                            <span className="text-fg-muted">
                              {(item.price * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {order.customer_note && (
                        <p className="mt-2 text-xs text-fg-muted">
                          <span className="font-medium">Customer note:</span> {order.customer_note}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
                        <span>Placed: {fmt(order.created_at, 'time', locale)}</span>
                        {order.acknowledged_at && (
                          <span>Acked: {fmt(order.acknowledged_at, 'time', locale)}</span>
                        )}
                        {order.ready_at && (
                          <span>Ready: {fmt(order.ready_at, 'time', locale)}</span>
                        )}
                        {order.served_at && (
                          <span>Served: {fmt(order.served_at, 'time', locale)}</span>
                        )}
                        {order.cancelled_at && (
                          <span>Cancelled: {fmt(order.cancelled_at, 'time', locale)}</span>
                        )}
                      </div>
                      <div className="mt-3">
                        <ReprintButton orderId={order.id} />
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            )
          })}
        </tbody>
      </table>
    </div>

    {/* Mobile: stacked cards */}
    <div className="space-y-2 md:hidden">
      {orders.map(order => {
        const isOpen = expanded.has(order.id)
        const badge = STATUS_BADGE[order.status] ?? { label: order.status, className: 'bg-surface text-fg-muted' }

        return (
          <div key={order.id} className="overflow-hidden rounded-lg border border-border bg-surface">
            <button
              type="button"
              onClick={() => toggle(order.id)}
              className="flex w-full items-start justify-between gap-3 p-3 text-start transition-colors active:bg-bg/50"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-fg">#{order.order_number}</span>
                  {order.tables && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
                      {order.tables.label} {order.tables.table_number}
                    </span>
                  )}
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${badge.className}`}>
                    {badge.label}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-fg-muted">
                  <span>
                    {fmt(order.created_at, 'date', locale)} · {fmt(order.created_at, 'time', locale)}
                  </span>
                  <span>{order.order_items.length} {order.order_items.length === 1 ? 'item' : 'items'}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="font-semibold text-fg nums">
                  {order.total_amount.toFixed(2)} {currency}
                </span>
                {isOpen
                  ? <ChevronDown className="h-4 w-4 text-fg-muted" />
                  : <ChevronRight className="h-4 w-4 text-fg-muted rtl:rotate-180" />
                }
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-border bg-bg/40 px-3 py-3">
                <div className="space-y-1.5">
                  {order.order_items.map(item => (
                    <div key={item.id} className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="min-w-0 flex-1 text-fg">
                        {item.quantity}× {localeName(item.name, locale)}
                        {item.note && (
                          <span className="ms-2 text-xs italic text-fg-muted">
                            &ldquo;{item.note}&rdquo;
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-fg-muted nums">
                        {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {order.customer_note && (
                  <p className="mt-2 text-xs text-fg-muted">
                    <span className="font-medium">Customer note:</span> {order.customer_note}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-fg-muted">
                  <span>Placed: {fmt(order.created_at, 'time', locale)}</span>
                  {order.acknowledged_at && <span>Acked: {fmt(order.acknowledged_at, 'time', locale)}</span>}
                  {order.ready_at && <span>Ready: {fmt(order.ready_at, 'time', locale)}</span>}
                  {order.served_at && <span>Served: {fmt(order.served_at, 'time', locale)}</span>}
                  {order.cancelled_at && <span>Cancelled: {fmt(order.cancelled_at, 'time', locale)}</span>}
                </div>
                <div className="mt-3">
                  <ReprintButton orderId={order.id} />
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
    </>
  )
}
