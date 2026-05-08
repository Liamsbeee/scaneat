# Phase 5G — Waiter i18n + Order History Table Label

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace all hardcoded English strings in the waiter board components with `useTranslations`, and show a consistent `{label} {table_number}` accent pill in the order history table.

**Architecture:** Three waiter components (`_service-card.tsx`, `_ready-card.tsx`, `_waiter-board.tsx`) get `useTranslations('waiter')` — they're already `'use client'` so no prop threading is needed. The `useElapsed` helpers are refactored to return raw minutes instead of formatted strings, letting the component format with `t`. The order history fix is two small edits to `actions.ts` and `_orders-table.tsx`.

**Tech Stack:** next-intl v4, React hooks, Supabase PostgREST select syntax.

---

## File Map

| File | Change |
|------|--------|
| `messages/en.json` | Add 11 keys under `waiter` |
| `messages/fr.json` | Add 11 keys under `waiter` |
| `messages/ar-MA.json` | Add 11 keys under `waiter` |
| `src/app/[locale]/waiter/_service-card.tsx` | `useTranslations`, refactor `useElapsed` → `useElapsedMins` |
| `src/app/[locale]/waiter/_ready-card.tsx` | `useTranslations`, refactor `useElapsed` → `useElapsedMins` |
| `src/app/[locale]/waiter/_waiter-board.tsx` | `useTranslations`, replace 8 hardcoded strings |
| `src/app/[locale]/dashboard/orders/actions.ts` | Add `table_number` to select + `OrderRow` type |
| `src/app/[locale]/dashboard/orders/_orders-table.tsx` | Render table label as accent pill |

---

## Task 1: Add missing waiter translation keys

**Files:**
- Modify: `messages/en.json`
- Modify: `messages/fr.json`
- Modify: `messages/ar-MA.json`

- [ ] **Step 1: Update `messages/en.json`**

In the `waiter` object, add the following keys (insert after `"title": "Service",`):

```json
"live": "Live",
"offline": "Offline — changes queued",
"sound": {
  "mute": "Mute alerts",
  "enable": "Enable alerts"
},
"push": {
  "enable": "Enable push notifications",
  "disable": "Disable push notifications"
},
"elapsed": {
  "justNow": "Just now",
  "minutesAgo": "{n}m ago",
  "readyMinutesAgo": "Ready {n}m ago"
},
"item": "item",
"items": "items",
```

The `waiter` section after the edit should look like:

```json
"waiter": {
  "title": "Service",
  "live": "Live",
  "offline": "Offline — changes queued",
  "sound": {
    "mute": "Mute alerts",
    "enable": "Enable alerts"
  },
  "push": {
    "enable": "Enable push notifications",
    "disable": "Disable push notifications"
  },
  "elapsed": {
    "justNow": "Just now",
    "minutesAgo": "{n}m ago",
    "readyMinutesAgo": "Ready {n}m ago"
  },
  "item": "item",
  "items": "items",
  "serviceRequests": "Service requests",
  "readyOrders": "Ready to serve",
  "noRequests": "No pending requests",
  "noReadyOrders": "No orders ready yet",
  "requestTypes": {
    "call_waiter": "Call waiter",
    "request_bill": "Request bill",
    "request_water": "Request water"
  },
  "actions": {
    "acknowledge": "Acknowledge",
    "done": "Done",
    "markServed": "Mark served"
  },
  "status": {
    "open": "New",
    "acknowledged": "Acknowledged"
  }
}
```

- [ ] **Step 2: Update `messages/fr.json`**

The `waiter` section after the edit:

```json
"waiter": {
  "title": "Service",
  "live": "En direct",
  "offline": "Hors ligne — modifications en attente",
  "sound": {
    "mute": "Désactiver les alertes",
    "enable": "Activer les alertes"
  },
  "push": {
    "enable": "Activer les notifications push",
    "disable": "Désactiver les notifications push"
  },
  "elapsed": {
    "justNow": "À l'instant",
    "minutesAgo": "il y a {n}min",
    "readyMinutesAgo": "Prêt il y a {n}min"
  },
  "item": "article",
  "items": "articles",
  "serviceRequests": "Demandes de service",
  "readyOrders": "Prêts à servir",
  "noRequests": "Aucune demande en attente",
  "noReadyOrders": "Aucune commande prête",
  "requestTypes": {
    "call_waiter": "Appel serveur",
    "request_bill": "Demande d'addition",
    "request_water": "Demande d'eau"
  },
  "actions": {
    "acknowledge": "Prendre en charge",
    "done": "Terminé",
    "markServed": "Marquer servi"
  },
  "status": {
    "open": "Nouveau",
    "acknowledged": "Pris en charge"
  }
}
```

- [ ] **Step 3: Update `messages/ar-MA.json`**

The `waiter` section after the edit:

```json
"waiter": {
  "title": "الخدمة",
  "live": "مباشر",
  "offline": "غير متصل — التغييرات في الانتظار",
  "sound": {
    "mute": "كتم التنبيهات",
    "enable": "تفعيل التنبيهات"
  },
  "push": {
    "enable": "تفعيل الإشعارات",
    "disable": "تعطيل الإشعارات"
  },
  "elapsed": {
    "justNow": "الآن",
    "minutesAgo": "منذ {n}د",
    "readyMinutesAgo": "جاهز منذ {n}د"
  },
  "item": "عنصر",
  "items": "عناصر",
  "serviceRequests": "طلبات الخدمة",
  "readyOrders": "جاهز للتقديم",
  "noRequests": "لا توجد طلبات معلقة",
  "noReadyOrders": "لا توجد طلبات جاهزة",
  "requestTypes": {
    "call_waiter": "استدعاء النادل",
    "request_bill": "طلب الفاتورة",
    "request_water": "طلب ماء"
  },
  "actions": {
    "acknowledge": "استلام",
    "done": "تم",
    "markServed": "تحديد كمُقدَّم"
  },
  "status": {
    "open": "جديد",
    "acknowledged": "مستلم"
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add messages/en.json messages/fr.json messages/ar-MA.json
git commit -m "i18n(waiter): add missing translation keys for waiter board components"
```

---

## Task 2: Translate `_service-card.tsx`

**Files:**
- Modify: `src/app/[locale]/waiter/_service-card.tsx`

- [ ] **Step 1: Replace the file contents**

Replace the entire file with:

```tsx
'use client'

import { useEffect, useState } from 'react'
import { Bell, CreditCard, Droplets } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'> & {
  tables: { label: string | null; table_number: number } | null
}

const TYPE_ICONS = {
  call_waiter:   Bell,
  request_bill:  CreditCard,
  request_water: Droplets,
}

const STATUS_COLORS: Record<string, string> = {
  open:         'border-warning bg-warning-subtle',
  acknowledged: 'border-border bg-surface',
}

function useElapsedMins(createdAt: string): number {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(tick => tick + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 60_000)
}

interface Props {
  request: ServiceRequest
  onUpdate: (id: string, newStatus: string) => void
}

export function ServiceCard({ request, onUpdate }: Props) {
  const t = useTranslations('waiter')
  const elapsedMins = useElapsedMins(request.created_at)
  const elapsed = elapsedMins < 1 ? t('elapsed.justNow') : t('elapsed.minutesAgo', { n: elapsedMins })

  const typeLabels: Record<string, string> = {
    call_waiter:   t('requestTypes.call_waiter'),
    request_bill:  t('requestTypes.request_bill'),
    request_water: t('requestTypes.request_water'),
  }

  const Icon = TYPE_ICONS[request.type as keyof typeof TYPE_ICONS] ?? Bell

  return (
    <div
      className={`rounded-lg border-2 p-3 transition-all ${STATUS_COLORS[request.status] ?? 'border-border bg-surface'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 shrink-0 text-fg-muted" />
          <span className="text-sm font-semibold text-fg">
            {typeLabels[request.type] ?? request.type}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {request.tables && (
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-white">
              {request.tables.label} {request.tables.table_number}
            </span>
          )}
          <span className="text-xs text-fg-muted" suppressHydrationWarning>{elapsed}</span>
        </div>
      </div>

      {request.note && (
        <p className="mt-1.5 text-xs text-fg-muted">📝 {request.note}</p>
      )}

      <div className="mt-3 flex gap-2">
        {request.status === 'open' && (
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            onClick={() => onUpdate(request.id, 'acknowledged')}
          >
            {t('actions.acknowledge')}
          </Button>
        )}
        <Button
          size="sm"
          className="flex-1"
          onClick={() => onUpdate(request.id, 'resolved')}
        >
          {t('actions.done')} ✓
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\[locale\]/waiter/_service-card.tsx
git commit -m "i18n(waiter): translate ServiceCard — replace hardcoded strings with useTranslations"
```

---

## Task 3: Translate `_ready-card.tsx`

**Files:**
- Modify: `src/app/[locale]/waiter/_ready-card.tsx`

- [ ] **Step 1: Replace the file contents**

```tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\[locale\]/waiter/_ready-card.tsx
git commit -m "i18n(waiter): translate ReadyCard — replace hardcoded strings with useTranslations"
```

---

## Task 4: Translate `_waiter-board.tsx`

**Files:**
- Modify: `src/app/[locale]/waiter/_waiter-board.tsx`

- [ ] **Step 1: Replace the file contents**

```tsx
'use client'

import { Bell, BellDot, BellOff, Wifi, WifiOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { useServiceRequests } from '@/hooks/use-service-requests'
import { useOrderQueue } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
import { useServiceWorker } from '@/hooks/use-service-worker'
import { usePushNotifications } from '@/hooks/use-push-notifications'
import { sendWaiterPush } from './push-actions'
import { ServiceCard } from './_service-card'
import { ReadyCard, type OrderWithItems } from './_ready-card'
import type { Tables } from '@/types/database'

type ServiceRequestWithTable = Tables<'service_requests'> & {
  tables: { label: string | null; table_number: number } | null
}

interface Props {
  restaurantId: string
  locale: string
  initialRequests: ServiceRequestWithTable[]
  initialReadyOrders: OrderWithItems[]
  updateServiceRequestStatus: (id: string, status: string) => Promise<{ error?: string }>
  updateOrderStatus: (id: string, status: string) => Promise<{ error?: string }>
}

export function WaiterBoard({
  restaurantId,
  locale,
  initialRequests,
  initialReadyOrders,
  updateServiceRequestStatus,
  updateOrderStatus,
}: Props) {
  useServiceWorker()
  const t = useTranslations('waiter')

  const { requests, updateStatus: updateRequest } = useServiceRequests(
    restaurantId,
    initialRequests,
    updateServiceRequestStatus,
    sendWaiterPush,
    locale,
  )
  const { orders, updateStatus: updateOrder } = useOrderQueue(
    restaurantId,
    initialReadyOrders,
    updateOrderStatus
  )
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const {
    isPushSupported,
    isSubscribed,
    isLoading: isPushLoading,
    subscribe,
    unsubscribe,
  } = usePushNotifications(restaurantId, 'waiter')

  const readyOrders = orders.filter(o => o.status === 'ready')
  const openRequests = requests.filter(r => r.status === 'open')
  const alertCount = openRequests.length + readyOrders.length
  useTabFlash(`(${alertCount}) Action needed!`, alertCount > 0)

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header */}
      <div className="flex shrink-0 items-center justify-end gap-3 border-b border-border bg-surface/50 px-4 py-2">
        {isOnline ? (
          <span className="flex items-center gap-1.5 text-xs font-medium text-success">
            <Wifi className="h-3 w-3" />
            {t('live')}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-md bg-warning-subtle px-2 py-1 text-xs font-medium text-warning">
            <WifiOff className="h-3 w-3" />
            {t('offline')}
          </span>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-2"
          onClick={toggleSound}
          title={soundEnabled ? t('sound.mute') : t('sound.enable')}
        >
          {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 text-fg-muted" />}
        </Button>

        {isPushSupported && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 px-2"
            onClick={isSubscribed ? unsubscribe : subscribe}
            disabled={isPushLoading}
            title={isSubscribed ? t('push.disable') : t('push.enable')}
          >
            <BellDot className={`h-4 w-4 ${isSubscribed ? 'text-accent' : 'text-fg-muted'}`} />
          </Button>
        )}
      </div>

      {/* Two-panel layout */}
      <div className="grid flex-1 grid-cols-2 divide-x divide-border overflow-hidden">
        {/* Left: Service requests */}
        <div className="flex flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
            <span className="text-sm font-semibold text-fg">{t('serviceRequests')}</span>
            {requests.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-warning text-xs font-bold text-white">
                {requests.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {requests.length === 0 ? (
              <p className="py-10 text-center text-sm text-fg-muted">{t('noRequests')}</p>
            ) : (
              requests.map(r => (
                <ServiceCard key={r.id} request={r} onUpdate={updateRequest} />
              ))
            )}
          </div>
        </div>

        {/* Right: Ready to serve */}
        <div className="flex flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
            <span className="text-sm font-semibold text-fg">{t('readyOrders')}</span>
            {readyOrders.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success text-xs font-bold text-white">
                {readyOrders.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {readyOrders.length === 0 ? (
              <p className="py-10 text-center text-sm text-fg-muted">{t('noReadyOrders')}</p>
            ) : (
              readyOrders.map(o => (
                <ReadyCard
                  key={o.id}
                  order={o}
                  onServe={id => updateOrder(id, 'served')}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/\[locale\]/waiter/_waiter-board.tsx
git commit -m "i18n(waiter): translate WaiterBoard — replace hardcoded strings with useTranslations"
```

---

## Task 5: Fix table label in order history

**Files:**
- Modify: `src/app/[locale]/dashboard/orders/actions.ts`
- Modify: `src/app/[locale]/dashboard/orders/_orders-table.tsx`

- [ ] **Step 1: Update `actions.ts` — add `table_number` to select and type**

Change the `OrderRow` type from:
```ts
tables: { label: string | null } | null
```
to:
```ts
tables: { label: string | null; table_number: number } | null
```

Change the query select from:
```ts
tables(label),
```
to:
```ts
tables(label, table_number),
```

The full updated `listOrders` query block (lines 68–76) becomes:

```ts
  let query = supabase
    .from('orders')
    .select(
      `id, order_number, status, total_amount, customer_note,
       created_at, acknowledged_at, ready_at, served_at, cancelled_at,
       tables(label, table_number),
       order_items(id, name, quantity, price, note)`,
      { count: 'exact' }
    )
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })
    .range(from, to)
```

- [ ] **Step 2: Update `_orders-table.tsx` — render accent pill**

In the table body, find the `<td>` that renders the table label (currently line 88):

```tsx
<td className="px-3 py-3 text-fg-muted">{order.tables?.label ?? '—'}</td>
```

Replace it with:

```tsx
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
```

- [ ] **Step 3: Commit**

```bash
git add src/app/\[locale\]/dashboard/orders/actions.ts src/app/\[locale\]/dashboard/orders/_orders-table.tsx
git commit -m "feat(orders): show table label+number as accent pill in order history"
```

---

## Task 6: Build verification

**Files:** none (read-only check)

- [ ] **Step 1: Run the production build**

```bash
npm run build
```

Expected: exits 0, no TypeScript errors. The build pre-renders all locale routes — any missing translation key or type mismatch will surface here.

- [ ] **Step 2: If the build fails on a missing translation key**

next-intl will throw at pre-render time with a message like `Missing message: waiter.elapsed.justNow`. Open the relevant message file and add the key. Then re-run `npm run build`.

- [ ] **Step 3: If the build fails on a TypeScript error in `_orders-table.tsx`**

The error will mention `table_number does not exist`. Confirm both the `OrderRow` type in `actions.ts` and the select string were updated in Task 5, Step 1.
