# Phase 5E: PWA Push Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Web Push notifications to the Kitchen KDS so staff receive OS-level alerts when new orders arrive, even when the browser tab is backgrounded or minimised.

**Architecture:** Kitchen staff subscribe to push directly in the browser (stored in a new `push_subscriptions` Supabase table). The existing Realtime handler in `use-order-queue` already fires for every new order INSERT; we extend it to call a server action that reads all subscriptions for the restaurant and sends Web Push messages via the `web-push` library (VAPID-authenticated). A custom service worker at `public/sw.js` receives the push event and shows a native browser notification; clicking it focuses the KDS tab. The waiter board is unchanged — `useOrderQueue` gets opt-in parameters so it stays backward-compatible.

**Tech Stack:** `web-push` npm package, Web Push API, Service Worker API, `push_subscriptions` Supabase table with RLS.

---

## Out of scope (deferred)

- Supabase webhook / edge-function trigger (would fire push even when browser is fully closed — acceptable limitation for v1; Realtime-based trigger covers the 95% case of backgrounded/minimised tabs)
- Push notifications on the waiter board
- Proper raster icons (SVG icon covers modern PWAs; raster PNGs can be added later)

---

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Push trigger | Realtime client calls server action | No webhook infra needed; covers backgrounded tab case |
| Duplicate suppression | `tag: order.id` in notification | Browser deduplicates if multiple KDS tabs both send push |
| `useOrderQueue` API | Make sendPush + locale optional | Waiter board uses same hook; backward compatible |
| SW scope | `public/sw.js` (root scope) | Simplest; no `next-pwa` which would fight Tailwind pinning |
| Icons | Single SVG | No raster deps; supported by all modern browsers |

---

## File Structure

```
public/
  sw.js                                  ← CREATE: service worker
  manifest.json                          ← CREATE: PWA manifest
  icons/
    icon.svg                             ← CREATE: terracotta brand icon

supabase/migrations/
  0011_push_subscriptions.sql            ← CREATE: table + RLS

src/
  types/
    database.ts                          ← MODIFY: add push_subscriptions type
  hooks/
    use-service-worker.ts                ← CREATE: SW registration
    use-push-notifications.ts            ← CREATE: subscribe/unsubscribe
    use-order-queue.ts                   ← MODIFY: call sendPush on INSERT
  app/[locale]/kitchen/
    push-actions.ts                      ← CREATE: saveSubscription, removeSubscription, sendPushNotification
    _kds-board.tsx                       ← MODIFY: push toggle button + SW registration
    layout.tsx                           ← MODIFY: PWA manifest metadata
```

---

## Tasks

### Task 1 — Install web-push + VAPID keys

**Files:** `package.json` (npm install), `.env.local` (manual)

- [ ] Install the package:

```bash
npm install web-push
npm install -D @types/web-push
```

Expected: exits 0, `web-push` appears in `package.json` dependencies.

- [ ] Generate VAPID keys:

```bash
node -e "const wp = require('web-push'); const k = wp.generateVAPIDKeys(); console.log('VAPID_PUBLIC_KEY=' + k.publicKey + '\nVAPID_PRIVATE_KEY=' + k.privateKey);"
```

Expected: prints two base64url strings.

- [ ] Append to `.env.local` (paste the values printed above — `NEXT_PUBLIC_VAPID_PUBLIC_KEY` equals `VAPID_PUBLIC_KEY`):

```
VAPID_PUBLIC_KEY=<paste-public-key>
VAPID_PRIVATE_KEY=<paste-private-key>
NEXT_PUBLIC_VAPID_PUBLIC_KEY=<paste-same-public-key>
VAPID_CONTACT_EMAIL=mailto:hamdaniabdellah5@gmail.com
```

- [ ] Commit:

```bash
git add package.json package-lock.json
git commit -m "chore: install web-push for PWA push notifications"
```

---

### Task 2 — Supabase migration: push_subscriptions table

**Files:** `supabase/migrations/0011_push_subscriptions.sql`

- [ ] Create `supabase/migrations/0011_push_subscriptions.sql`:

```sql
create table public.push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete cascade not null,
  restaurant_id uuid references public.restaurants(id) on delete cascade not null,
  endpoint      text unique not null,
  p256dh        text not null,
  auth_key      text not null,
  created_at    timestamptz default now() not null
);

alter table public.push_subscriptions enable row level security;

create policy "Users manage own push subscriptions"
  on public.push_subscriptions
  for all
  to authenticated
  using  (user_id = auth.uid())
  with check (user_id = auth.uid());

comment on table public.push_subscriptions is
  'Web Push subscriptions for staff kitchen alerts.';
```

- [ ] Apply to Supabase — paste the SQL into:
  https://supabase.com/dashboard/project/rgehwmaqzcghufkbzgia/sql/new

  Click **Run**. Expected: "Success. No rows returned."

- [ ] Commit:

```bash
git add supabase/migrations/0011_push_subscriptions.sql
git commit -m "feat(db): add push_subscriptions table for web push"
```

---

### Task 3 — Add database type

**Files:** `src/types/database.ts`

- [ ] In `src/types/database.ts`, find the `platform_admins` table type block (around line 264). Insert the following **immediately after** the closing `}` of `platform_admins` and before `restaurant_invites`:

```ts
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          restaurant_id: string
          user_id: string
        }
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          restaurant_id: string
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          restaurant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
```

- [ ] Verify TypeScript compiles:

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: no output (no errors).

- [ ] Commit:

```bash
git add src/types/database.ts
git commit -m "feat(types): add push_subscriptions database type"
```

---

### Task 4 — Push server actions

**Files:** `src/app/[locale]/kitchen/push-actions.ts` (create)

- [ ] Create `src/app/[locale]/kitchen/push-actions.ts` with the exact content below.

  The service-role client reads all subscriptions for a restaurant (bypasses RLS). Expired subscriptions (410 Gone) are auto-deleted.

```ts
'use server'

import webpush from 'web-push'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'

webpush.setVapidDetails(
  process.env.VAPID_CONTACT_EMAIL!,
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!,
)

function serviceRole() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

export async function saveSubscription(
  restaurantId: string,
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
): Promise<{ error?: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(
      {
        user_id: user.id,
        restaurant_id: restaurantId,
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth_key: sub.keys.auth,
      },
      { onConflict: 'endpoint' },
    )
  if (error) return { error: error.message }
  return {}
}

export async function removeSubscription(endpoint: string): Promise<{ error?: string }> {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('push_subscriptions')
    .delete()
    .eq('endpoint', endpoint)
    .eq('user_id', user.id)
  if (error) return { error: error.message }
  return {}
}

export async function sendPushNotification(
  restaurantId: string,
  payload: { title: string; body: string; url: string },
): Promise<void> {
  const admin = serviceRole()
  const { data: subs } = await admin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth_key')
    .eq('restaurant_id', restaurantId)

  if (!subs || subs.length === 0) return

  await Promise.allSettled(
    subs.map(async sub => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth_key } },
          JSON.stringify(payload),
        )
      } catch (err: unknown) {
        if (
          err &&
          typeof err === 'object' &&
          'statusCode' in err &&
          (err as { statusCode: number }).statusCode === 410
        ) {
          await admin.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
        }
      }
    }),
  )
}
```

- [ ] Commit:

```bash
git add src/app/[locale]/kitchen/push-actions.ts
git commit -m "feat(kitchen): add push notification server actions"
```

---

### Task 5 — Service worker

**Files:** `public/sw.js` (create)

- [ ] Create `public/sw.js`:

```js
self.addEventListener('push', event => {
  const data = event.data?.json() ?? {}
  const title = data.title ?? 'Nouvelle commande'
  const options = {
    body: data.body ?? "Une commande vient d'arriver",
    icon: '/icons/icon.svg',
    badge: '/icons/icon.svg',
    tag: data.tag ?? 'new-order',
    renotify: true,
    data: { url: data.url ?? '/fr/kitchen' },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const targetUrl = event.notification.data?.url ?? '/fr/kitchen'
  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        for (const client of clientList) {
          if (client.url.includes('/kitchen') && 'focus' in client) {
            return client.focus()
          }
        }
        return clients.openWindow(targetUrl)
      }),
  )
})
```

- [ ] Commit:

```bash
git add public/sw.js
git commit -m "feat(pwa): add service worker for push notifications"
```

---

### Task 6 — PWA manifest + app icon

**Files:** `public/manifest.json` (create), `public/icons/icon.svg` (create)

- [ ] Create `public/icons/icon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">
  <rect width="192" height="192" rx="28" fill="#C9501C"/>
  <text x="96" y="134" font-size="88" text-anchor="middle"
        font-family="system-ui,sans-serif" font-weight="700" fill="#FFFFFF">SE</text>
</svg>
```

- [ ] Create `public/manifest.json`:

```json
{
  "name": "ScanEat Kitchen",
  "short_name": "Kitchen",
  "description": "ScanEat kitchen display system",
  "start_url": "/fr/kitchen",
  "display": "standalone",
  "background_color": "#FAFAF8",
  "theme_color": "#C9501C",
  "icons": [
    {
      "src": "/icons/icon.svg",
      "sizes": "any",
      "type": "image/svg+xml",
      "purpose": "any maskable"
    }
  ]
}
```

- [ ] Commit:

```bash
git add public/manifest.json public/icons/icon.svg
git commit -m "feat(pwa): add manifest and app icon"
```

---

### Task 7 — Kitchen layout: PWA metadata

**Files:** `src/app/[locale]/kitchen/layout.tsx` (modify)

- [ ] Add a `Metadata` export to `src/app/[locale]/kitchen/layout.tsx`. Open the file and add the following import and export **before** the default export function:

```ts
import type { Metadata } from 'next'

export const metadata: Metadata = {
  manifest: '/manifest.json',
  themeColor: '#C9501C',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ScanEat Kitchen',
  },
}
```

The `import { redirect }` and `import { getStaffContext }` lines that are already in the file stay untouched. The full file after the edit:

```ts
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { getStaffContext } from '@/lib/staff-context'

export const metadata: Metadata = {
  manifest: '/manifest.json',
  themeColor: '#C9501C',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ScanEat Kitchen',
  },
}

export default async function KitchenLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()

  if (!ctx) redirect(`/${locale}/sign-in`)
  if (ctx.role === 'waiter') redirect(`/${locale}/waiter`)

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-4 py-3">
        <span className="text-lg font-bold text-fg">
          Scan<span className="text-accent">Eat</span>
        </span>
        <span className="text-sm text-fg-muted">{ctx.restaurantName}</span>
        <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-xs font-medium text-accent">
          Kitchen
        </span>
      </header>
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  )
}
```

- [ ] Verify build:

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] Commit:

```bash
git add src/app/[locale]/kitchen/layout.tsx
git commit -m "feat(kitchen): add PWA manifest metadata to kitchen layout"
```

---

### Task 8 — use-service-worker hook

**Files:** `src/hooks/use-service-worker.ts` (create)

- [ ] Create `src/hooks/use-service-worker.ts`:

```ts
'use client'

import { useEffect } from 'react'

export function useServiceWorker() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])
}
```

- [ ] Commit:

```bash
git add src/hooks/use-service-worker.ts
git commit -m "feat(hooks): add useServiceWorker registration hook"
```

---

### Task 9 — use-push-notifications hook

**Files:** `src/hooks/use-push-notifications.ts` (create)

- [ ] Create `src/hooks/use-push-notifications.ts`:

```ts
'use client'

import { useCallback, useEffect, useState } from 'react'
import { saveSubscription, removeSubscription } from '@/app/[locale]/kitchen/push-actions'

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  return Uint8Array.from([...rawData].map(c => c.charCodeAt(0)))
}

export function usePushNotifications(restaurantId: string) {
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const isPushSupported =
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window

  useEffect(() => {
    if (!isPushSupported) return
    navigator.serviceWorker.ready.then(reg => {
      reg.pushManager.getSubscription().then(sub => {
        setIsSubscribed(!!sub)
      })
    })
  }, [isPushSupported])

  const subscribe = useCallback(async () => {
    if (!isPushSupported) return
    setIsLoading(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') return

      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(
          process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
        ),
      })

      const rawKey = sub.getKey('p256dh')
      const rawAuth = sub.getKey('auth')
      if (!rawKey || !rawAuth) return

      const result = await saveSubscription(restaurantId, {
        endpoint: sub.endpoint,
        keys: {
          p256dh: btoa(String.fromCharCode(...new Uint8Array(rawKey))),
          auth: btoa(String.fromCharCode(...new Uint8Array(rawAuth))),
        },
      })
      if (!result.error) setIsSubscribed(true)
    } finally {
      setIsLoading(false)
    }
  }, [isPushSupported, restaurantId])

  const unsubscribe = useCallback(async () => {
    if (!isPushSupported) return
    setIsLoading(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (!sub) return
      await removeSubscription(sub.endpoint)
      await sub.unsubscribe()
      setIsSubscribed(false)
    } finally {
      setIsLoading(false)
    }
  }, [isPushSupported])

  return { isPushSupported, isSubscribed, isLoading, subscribe, unsubscribe }
}
```

- [ ] Commit:

```bash
git add src/hooks/use-push-notifications.ts
git commit -m "feat(hooks): add usePushNotifications hook"
```

---

### Task 10 — Extend useOrderQueue to trigger push on new order

**Files:** `src/hooks/use-order-queue.ts` (modify)

`sendPush` and `locale` are **optional** so the waiter board (which calls this hook with 3 args) is unaffected.

- [ ] Replace the entire contents of `src/hooks/use-order-queue.ts` with:

```ts
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  getActiveOrders,
  putOrders,
  patchOrderStatus as idbPatch,
  removeOrder,
} from '@/lib/idb/orders'
import {
  enqueuePendingAction,
  getAllPendingActions,
  clearPendingAction,
} from '@/lib/idb/pending-actions'
import { useSoundAlert } from './use-sound-alert'
import { useOnlineStatus } from './use-online-status'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
export type OrderWithItems = Order & { order_items: OrderItem[] }

const ACTIVE = ['pending', 'acknowledged', 'preparing', 'ready'] as const
type ActiveStatus = (typeof ACTIVE)[number]

function isActive(status: string): status is ActiveStatus {
  return (ACTIVE as readonly string[]).includes(status)
}

export function useOrderQueue(
  restaurantId: string,
  initialOrders: OrderWithItems[],
  serverUpdateStatus: (orderId: string, newStatus: string) => Promise<{ error?: string }>,
  sendPush?: (restaurantId: string, payload: { title: string; body: string; url: string }) => Promise<void>,
  locale?: string,
) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders)
  const knownIds = useRef(new Set(initialOrders.map(o => o.id)))
  const { playAlert } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const supabase = createClient()

  useEffect(() => {
    getActiveOrders(restaurantId).then(cached => {
      if (cached.length > 0) setOrders(cached)
    })
  }, [restaurantId])

  useEffect(() => {
    putOrders(orders)
  }, [orders])

  useEffect(() => {
    const filter = `restaurant_id=eq.${restaurantId}`
    const channel = supabase
      .channel(`kds:${restaurantId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders', filter },
        async payload => {
          const newOrder = payload.new as Order
          if (!isActive(newOrder.status)) return
          const { data: items } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', newOrder.id)
          const orderWithItems: OrderWithItems = { ...newOrder, order_items: items ?? [] }
          setOrders(prev => {
            if (prev.find(o => o.id === newOrder.id)) return prev
            return [...prev, orderWithItems]
          })
          if (!knownIds.current.has(newOrder.id)) {
            knownIds.current.add(newOrder.id)
            playAlert()
            if (sendPush) {
              sendPush(restaurantId, {
                title: `Commande #${String(newOrder.order_number).padStart(3, '0')}`,
                body: `${(items ?? []).length} article${(items ?? []).length !== 1 ? 's' : ''}`,
                url: `/${locale ?? 'fr'}/kitchen`,
              }).catch(() => {})
            }
          }
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter },
        payload => {
          const updated = payload.new as Order
          setOrders(prev =>
            prev
              .map(o => (o.id === updated.id ? { ...o, ...updated } : o))
              .filter(o => isActive(o.status)),
          )
          if (!isActive(updated.status)) removeOrder(updated.id)
        },
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, supabase, playAlert, sendPush, locale])

  useEffect(() => {
    if (!isOnline) return
    getAllPendingActions().then(async pending => {
      for (const action of pending) {
        if (action.type !== 'update_order_status') continue
        const result = await serverUpdateStatus(action.id, action.newStatus)
        if (!result.error && action.key != null) await clearPendingAction(action.key)
      }
    })
  }, [isOnline, serverUpdateStatus])

  const updateStatus = useCallback(
    async (orderId: string, newStatus: string) => {
      setOrders(prev =>
        prev
          .map(o => (o.id === orderId ? { ...o, status: newStatus } : o))
          .filter(o => isActive(o.status)),
      )
      await idbPatch(orderId, newStatus)
      if (!isActive(newStatus)) removeOrder(orderId)

      if (!isOnline) {
        await enqueuePendingAction({
          type: 'update_order_status',
          id: orderId,
          newStatus,
          ts: Date.now(),
        })
        return
      }

      const result = await serverUpdateStatus(orderId, newStatus)
      if (result.error) {
        const { data } = await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('restaurant_id', restaurantId)
          .in('status', [...ACTIVE])
          .order('created_at', { ascending: true })
        if (data) setOrders(data as OrderWithItems[])
      }
    },
    [isOnline, restaurantId, serverUpdateStatus, supabase],
  )

  return { orders, updateStatus }
}
```

- [ ] Verify TypeScript:

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: no errors.

- [ ] Commit:

```bash
git add src/hooks/use-order-queue.ts
git commit -m "feat(kitchen): trigger push notification on new order INSERT"
```

---

### Task 11 — Integrate push toggle into KDS board

**Files:** `src/app/[locale]/kitchen/_kds-board.tsx` (modify)

- [ ] Replace the entire contents of `src/app/[locale]/kitchen/_kds-board.tsx` with:

```tsx
'use client'

import { Bell, BellDot, BellOff, Maximize2, Minimize2, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFullscreen } from '@/hooks/use-fullscreen'
import { useOrderQueue } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
import { usePushNotifications } from '@/hooks/use-push-notifications'
import { useServiceWorker } from '@/hooks/use-service-worker'
import { sendPushNotification } from './push-actions'
import { OrderCard, type OrderWithItems } from './_order-card'

const COLUMNS = [
  { status: 'pending',      label: 'New' },
  { status: 'acknowledged', label: 'Acknowledged' },
  { status: 'preparing',    label: 'Preparing' },
  { status: 'ready',        label: 'Ready' },
] as const

interface Props {
  restaurantId: string
  initialOrders: OrderWithItems[]
  locale: string
  updateOrderStatus: (orderId: string, newStatus: string) => Promise<{ error?: string }>
}

export function KDSBoard({ restaurantId, initialOrders, locale, updateOrderStatus }: Props) {
  useServiceWorker()

  const { orders, updateStatus } = useOrderQueue(
    restaurantId,
    initialOrders,
    updateOrderStatus,
    sendPushNotification,
    locale,
  )
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const {
    isPushSupported,
    isSubscribed,
    isLoading: isPushLoading,
    subscribe,
    unsubscribe,
  } = usePushNotifications(restaurantId)

  const pendingCount = orders.filter(o => o.status === 'pending').length
  useTabFlash(`(${pendingCount}) New orders!`, pendingCount > 0)

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header: status indicators */}
      <div className="flex shrink-0 items-center justify-end gap-3 border-b border-border bg-surface/50 px-4 py-2">
        {isOnline ? (
          <span className="flex items-center gap-1.5 text-xs font-medium text-success">
            <Wifi className="h-3 w-3" />
            Live
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-md bg-warning-subtle px-2 py-1 text-xs font-medium text-warning">
            <WifiOff className="h-3 w-3" />
            Offline — changes queued
          </span>
        )}

        {/* Sound toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-2"
          onClick={toggleSound}
          title={soundEnabled ? 'Mute alerts' : 'Enable alerts'}
        >
          {soundEnabled
            ? <Bell className="h-4 w-4" />
            : <BellOff className="h-4 w-4 text-fg-muted" />}
        </Button>

        {/* Push notifications toggle (hidden on unsupported browsers) */}
        {isPushSupported && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 px-2"
            onClick={isSubscribed ? unsubscribe : subscribe}
            disabled={isPushLoading}
            title={isSubscribed ? 'Disable push notifications' : 'Enable push notifications'}
          >
            <BellDot
              className={`h-4 w-4 ${isSubscribed ? 'text-accent' : 'text-fg-muted'}`}
            />
          </Button>
        )}

        {/* Fullscreen toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-2"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen
            ? <Minimize2 className="h-4 w-4" />
            : <Maximize2 className="h-4 w-4" />}
        </Button>
      </div>

      {/* 4-column Kanban */}
      <div className="grid flex-1 grid-cols-4 divide-x divide-border overflow-hidden">
        {COLUMNS.map(col => {
          const colOrders = orders.filter(o => o.status === col.status)
          return (
            <div key={col.status} className="flex flex-col overflow-hidden">
              <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
                <span className="text-sm font-semibold text-fg">{col.label}</span>
                {colOrders.length > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                    {colOrders.length}
                  </span>
                )}
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-2">
                {colOrders.length === 0 ? (
                  <p className="py-10 text-center text-sm text-fg-muted">—</p>
                ) : (
                  colOrders.map(order => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      onAction={updateStatus}
                      locale={locale}
                    />
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
```

- [ ] Commit:

```bash
git add src/app/[locale]/kitchen/_kds-board.tsx
git commit -m "feat(kitchen): add push notification toggle to KDS sub-header"
```

---

### Task 12 — Full build verification

- [ ] Run the build:

```bash
npm run build 2>&1 | tail -30
```

Expected: all routes compiled, zero TypeScript errors. If `web-push` triggers a "module not found" in an edge runtime, check that `push-actions.ts` is only imported in server actions (it is — `_kds-board.tsx` imports it and Next.js knows it's a server action because of `'use server'`).

- [ ] Start dev server and do a quick smoke test:

```bash
npm run dev
```

1. Open `http://localhost:3000/fr/kitchen`
2. DevTools → Application → Service Workers → confirm `sw.js` is registered with scope `/`
3. DevTools → Application → Manifest → confirm "ScanEat Kitchen" manifest loads
4. Click the `BellDot` button → browser prompts for notification permission → click **Allow**
5. Button accent-colour confirms subscription is active
6. In DevTools → Application → Push Messaging → send a test push payload:
   ```json
   {"title":"Commande #001","body":"3 articles","url":"/fr/kitchen"}
   ```
7. Verify OS notification appears
8. Click the notification → KDS tab gains focus

- [ ] Tag the phase:

```bash
git tag phase-5e-pwa-push
```

---

## Verification

### Functional smoke test
- [ ] SW registers on KDS page load (DevTools → Application → Service Workers)
- [ ] Manifest loads with correct name/icon/theme-color
- [ ] Clicking BellDot (push unsubscribed) → permission prompt → subscription saved in Supabase `push_subscriptions` table
- [ ] BellDot turns accent-colored after subscribing
- [ ] Clicking subscribed BellDot → subscription row removed from Supabase + SW unsubscribed
- [ ] When backgrounded: placing an order from `/menu/[qrToken]` → OS notification fires → clicking focuses KDS tab
- [ ] Waiter board still works (builds, Realtime still fires) with no regression

### Security checklist
- [ ] `VAPID_PRIVATE_KEY` is server-only (no `NEXT_PUBLIC_` prefix) — not exposed to client
- [ ] `saveSubscription` validates `auth.getUser()` before inserting
- [ ] RLS policy on `push_subscriptions` ensures users only read/write their own rows
- [ ] Service-role key only used in `push-actions.ts` (server action), not imported anywhere client-side
- [ ] Expired subscriptions (410 Gone) are auto-deleted from DB

---

## What comes next (Phase 5F candidates)
- Push notifications for waiter board (service requests + ready orders)
- Proper raster PWA icons (192×192 and 512×512 PNGs)
- Supabase webhook → edge function trigger (so push fires even when browser is fully closed)
- Multi-language push payload (use subscriber's stored locale preference)
