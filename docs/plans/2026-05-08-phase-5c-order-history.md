# Phase 5C — Order History Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an Order History page at `/[locale]/dashboard/orders` so restaurant owners can browse, filter, and inspect past orders.

**Architecture:** Server-rendered page driven by URL search params (`status`, `period`, `page`). A server action queries `orders` + nested `order_items` + `tables(label)` directly through RLS (no new RPC). Filters and expandable rows are thin client components.

**Tech Stack:** Next.js 14 App Router, Supabase server client, Tailwind CSS design tokens, Lucide icons.

---

## File Structure

| Path | Role |
|------|------|
| `src/app/[locale]/dashboard/orders/actions.ts` | `listOrders()` server action — query + pagination |
| `src/app/[locale]/dashboard/orders/_filters.tsx` | Client component — status tabs + period selector, updates URL |
| `src/app/[locale]/dashboard/orders/_orders-table.tsx` | Client component — table with per-row expand, shows items + timestamps |
| `src/app/[locale]/dashboard/orders/page.tsx` | Server page — reads searchParams, fetches data, composes UI |
| `src/app/[locale]/dashboard/orders/loading.tsx` | Skeleton shown during SSR |
| `src/app/[locale]/dashboard/_components/sidebar.tsx` | **Modified** — add Orders nav link |

---

## Task 1: Sidebar — add Orders nav link

**Files:**
- Modify: `src/app/[locale]/dashboard/_components/sidebar.tsx`

- [ ] **Open the file and replace the imports + nav content:**

```tsx
'use client'

import { LayoutDashboard, UtensilsCrossed, QrCode, Users, Settings, ChefHat, ConciergeBell, BarChart3, ClipboardList } from 'lucide-react'
import { NavLink } from './nav-link'
import { UserMenu } from './user-menu'

interface Props {
  restaurant: { id: string; name: string }
  userEmail: string
  locale: string
}

export function Sidebar({ restaurant, userEmail, locale }: Props) {
  const base = `/${locale}/dashboard`
  return (
    <aside className="flex w-60 shrink-0 flex-col border-e border-border bg-surface">
      <div className="border-b border-border p-4">
        <p className="text-lg font-semibold text-fg">
          Scan<span className="text-accent">Eat</span>
        </p>
        <p className="mt-1 truncate text-sm text-fg-muted">{restaurant.name}</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        <NavLink href={base}                        icon={LayoutDashboard} label="Overview" />
        <NavLink href={`${base}/menu`}              icon={UtensilsCrossed} label="Menu" />
        <NavLink href={`${base}/tables`}            icon={QrCode}          label="Tables" />
        <NavLink href={`${base}/staff`}             icon={Users}           label="Staff" />
        <NavLink href={`${base}/analytics`}         icon={BarChart3}       label="Analytics" />
        <NavLink href={`${base}/orders`}            icon={ClipboardList}   label="Orders" />
        <NavLink href={`${base}/settings`}          icon={Settings}        label="Settings" />
        <div className="my-1 border-t border-border" />
        <NavLink href={`/${locale}/kitchen`} icon={ChefHat}        label="Kitchen view" />
        <NavLink href={`/${locale}/waiter`}  icon={ConciergeBell}  label="Waiter view" />
      </nav>
      <UserMenu email={userEmail} locale={locale} />
    </aside>
  )
}
```

- [ ] **Commit:**

```bash
git add src/app/\[locale\]/dashboard/_components/sidebar.tsx
git commit -m "feat(orders): add Orders link to dashboard sidebar"
```

---

## Task 2: Server action — `listOrders`

**Files:**
- Create: `src/app/[locale]/dashboard/orders/actions.ts`

- [ ] **Create the file with the full content below:**

```ts
'use server'

import { createClient } from '@/lib/supabase/server'

export type OrderStatus = 'all' | 'active' | 'completed' | 'cancelled'
export type OrderPeriod = 'today' | '7' | '30'

export interface OrderItem {
  id: string
  name: Record<string, string>
  quantity: number
  price: number
  note: string | null
}

export interface OrderRow {
  id: string
  order_number: number
  status: string
  total_amount: number
  customer_note: string | null
  created_at: string
  acknowledged_at: string | null
  ready_at: string | null
  served_at: string | null
  cancelled_at: string | null
  tables: { label: string | null } | null
  order_items: OrderItem[]
}

export interface ListOrdersResult {
  orders: OrderRow[]
  total: number
  pageCount: number
}

const PAGE_SIZE = 25

export async function listOrders({
  restaurantId,
  status = 'all',
  period = '30',
  page = 1,
}: {
  restaurantId: string
  status?: OrderStatus
  period?: OrderPeriod
  page?: number
}): Promise<ListOrdersResult> {
  const supabase = await createClient()

  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  const now = new Date()
  let sinceDate: string | null = null
  if (period === 'today') {
    sinceDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
  } else if (period === '7') {
    const d = new Date(now)
    d.setDate(d.getDate() - 7)
    sinceDate = d.toISOString()
  } else if (period === '30') {
    const d = new Date(now)
    d.setDate(d.getDate() - 30)
    sinceDate = d.toISOString()
  }

  let query = supabase
    .from('orders')
    .select(
      `id, order_number, status, total_amount, customer_note,
       created_at, acknowledged_at, ready_at, served_at, cancelled_at,
       tables(label),
       order_items(id, name, quantity, price, note)`,
      { count: 'exact' }
    )
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (status === 'active') {
    query = query.in('status', ['pending', 'acknowledged', 'ready'])
  } else if (status === 'completed') {
    query = query.eq('status', 'served')
  } else if (status === 'cancelled') {
    query = query.eq('status', 'cancelled')
  }

  if (sinceDate) {
    query = query.gte('created_at', sinceDate)
  }

  const { data, count, error } = await query
  if (error) throw error

  return {
    orders: (data ?? []) as unknown as OrderRow[],
    total: count ?? 0,
    pageCount: Math.ceil((count ?? 0) / PAGE_SIZE),
  }
}
```

- [ ] **Commit:**

```bash
git add src/app/\[locale\]/dashboard/orders/actions.ts
git commit -m "feat(orders): server action listOrders with status/period/pagination filters"
```

---

## Task 3: `_filters.tsx` — status tabs + period selector

**Files:**
- Create: `src/app/[locale]/dashboard/orders/_filters.tsx`

- [ ] **Create the file:**

```tsx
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
```

- [ ] **Commit:**

```bash
git add src/app/\[locale\]/dashboard/orders/_filters.tsx
git commit -m "feat(orders): OrderFilters client component — status tabs + period selector"
```

---

## Task 4: `_orders-table.tsx` — expandable rows

**Files:**
- Create: `src/app/[locale]/dashboard/orders/_orders-table.tsx`

- [ ] **Create the file:**

```tsx
'use client'

import React, { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { OrderRow } from './actions'

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending:      { label: 'Pending',    className: 'bg-warning-subtle text-warning' },
  acknowledged: { label: 'In kitchen', className: 'bg-info-subtle text-info' },
  ready:        { label: 'Ready',      className: 'bg-success-subtle text-success' },
  served:       { label: 'Served',     className: 'border border-border bg-bg text-fg-muted' },
  cancelled:    { label: 'Cancelled',  className: 'bg-danger-subtle text-danger' },
}

function fmt(iso: string, type: 'date' | 'time') {
  const d = new Date(iso)
  return type === 'date'
    ? d.toLocaleDateString([], { day: '2-digit', month: 'short' })
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function localeName(name: Record<string, string>, locale: string): string {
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
      next.has(id) ? next.delete(id) : next.add(id)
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
    <div className="overflow-hidden rounded-lg border border-border">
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
                  <td className="px-3 py-3 text-fg-muted">{order.tables?.label ?? '—'}</td>
                  <td className="px-3 py-3 text-fg-muted">
                    {fmt(order.created_at, 'date')}
                    <span className="ms-1.5 text-xs">{fmt(order.created_at, 'time')}</span>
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
                        <span>Placed: {fmt(order.created_at, 'time')}</span>
                        {order.acknowledged_at && (
                          <span>Acked: {fmt(order.acknowledged_at, 'time')}</span>
                        )}
                        {order.ready_at && (
                          <span>Ready: {fmt(order.ready_at, 'time')}</span>
                        )}
                        {order.served_at && (
                          <span>Served: {fmt(order.served_at, 'time')}</span>
                        )}
                        {order.cancelled_at && (
                          <span>Cancelled: {fmt(order.cancelled_at, 'time')}</span>
                        )}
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
  )
}
```

- [ ] **Commit:**

```bash
git add src/app/\[locale\]/dashboard/orders/_orders-table.tsx
git commit -m "feat(orders): OrdersTable client component with expandable rows"
```

---

## Task 5: `page.tsx` + `loading.tsx` — server page + skeleton

**Files:**
- Create: `src/app/[locale]/dashboard/orders/page.tsx`
- Create: `src/app/[locale]/dashboard/orders/loading.tsx`

- [ ] **Create `loading.tsx`:**

```tsx
export default function OrdersLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="h-7 w-24 rounded bg-surface" />
          <div className="h-4 w-52 rounded bg-surface" />
        </div>
        <div className="h-9 w-80 rounded bg-surface" />
      </div>
      <div className="h-72 rounded-lg bg-surface" />
    </div>
  )
}
```

- [ ] **Create `page.tsx`:**

```tsx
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
```

- [ ] **Commit:**

```bash
git add src/app/\[locale\]/dashboard/orders/page.tsx src/app/\[locale\]/dashboard/orders/loading.tsx
git commit -m "feat(orders): Order History page — server-rendered with filters, table, and pagination"
```

---

## Verification

- [ ] **Build check:** `npm run build` — must pass with zero TypeScript errors.
- [ ] **Visual smoke test (dev server):**
  - Navigate to `/fr/dashboard/orders` — page renders with table or empty state.
  - Switch status tabs (Active, Completed, Cancelled) — URL updates, table re-fetches.
  - Switch period (Today, 7 days, 30 days) — same.
  - Click any order row — expands to show items + timestamps.
  - Click again — collapses.
  - Confirm sidebar "Orders" link is active-highlighted when on this page.
- [ ] **Security check:** Confirm you cannot access `/fr/dashboard/orders` when signed out — middleware refreshes session and the layout guard should redirect to sign-in.

---

## What comes next (Phase 5D candidates)

1. Full-screen KDS mode — kiosk button on kitchen page, Fullscreen API
2. PWA push notifications — VAPID keys, service worker, background alerts for kitchen
