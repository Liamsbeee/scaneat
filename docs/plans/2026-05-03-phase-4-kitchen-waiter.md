# ScanEat — Phase 4: Kitchen + Waiter Dashboards

> **For agentic workers:** Use `superpowers:subagent-driven-development` to execute this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give kitchen and waiter staff real-time visibility into the order queue and service-request inbox. Kitchen staff get a tablet-landscape Kanban board (KDS) to advance orders through the pipeline; waiters get a two-panel dashboard to clear service requests and pick up ready orders. Both dashboards survive momentary wifi loss via IndexedDB caching and an optimistic write queue that replays on reconnect.

**Architecture:** Two sibling routes — `/[locale]/kitchen` and `/[locale]/waiter` — each with a server-component layout guard (queries `restaurant_members.role`) and an SSR page that seeds the initial data. Client boards subscribe to `postgres_changes` on `orders` + `service_requests` filtered by `restaurant_id`. A shared idb layer (`idb` package) caches the active queue and holds a pending-actions store for offline mutations. Status transitions go through two new SECURITY DEFINER RPCs that enforce valid state-machine moves and populate timestamp fields atomically. Sound alerts use the Web Audio API (no binary asset). Owners can reach both dashboards via two new sidebar links in the owner dashboard.

**Out of scope (deferred):**
- Receipt / PDF printing → Phase 5
- AI image generation → Phase 5
- Full-screen KDS mode / kitchen printer integration → Phase 5
- Multi-restaurant switcher for staff → Phase 5
- Push Notifications (PWA) → Phase 5
- Post-login role-based redirect for staff invites (staff still bookmark their URL directly) → Phase 5

---

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Dashboard split | Two separate routes `/kitchen` + `/waiter` | Different form factors (landscape KDS grid vs dual-pane); clear URL bookmarks for staff |
| Owner access | Owner role passes both layout guards | Owner monitors everything without a separate staff account |
| Status transitions | SECURITY DEFINER RPCs `update_order_status` + `update_service_request_status` | Enforces valid transitions; populates timestamp fields (`acknowledged_at`, `ready_at`, etc.) atomically |
| Realtime transport | `postgres_changes` subscriptions filtered by `restaurant_id` | Data already in DB; any client's write (server action, direct SDK) surfaces automatically |
| idb package | `idb` (typed, ~2KB) | Earmarked since Phase 1; full TypeScript schema; works in Next.js client components |
| Offline write queue | `pendingActions` store in idb, flushed on `online` event | Handles wifi blips common in restaurants without UX disruption |
| Sound | Web Audio API two-tone chime (`playChime()` util) | Zero binary assets; no extra package; pleasant and audible in kitchen noise |
| Alert trigger | New `pending` orders (kitchen) and new `open` service requests + new `ready` orders (waiter) | Only unexpected inbound events should interrupt; status advances are staff-initiated |
| Tab title flash | `document.title` alternating on interval, cleared on focus | Works in all browsers; zero UI overhead |
| KDS layout | 4-column CSS Grid (pending / acknowledged / preparing / ready), each column scrolls independently | Classic KDS Kanban; tablet-landscape optimized at 1024px+ |
| Waiter layout | Two equal-width panels (service requests left, ready orders right) | Both at a glance; most important actions visible without scrolling |
| Warning threshold | Pending unacknowledged > 5 min → amber; Preparing > 15 min → red | Common kitchen SLA thresholds |
| Staff context helper | `src/lib/staff-context.ts` exports `getStaffContext()` | Avoids duplicating the auth + membership fetch across layout and page |

---

## File Structure (additions / modifications)

```
scaneat/
├── docs/plans/
│   └── 2026-05-03-phase-4-kitchen-waiter.md          # this file
│
├── supabase/migrations/
│   └── 0007_phase4_staff_realtime.sql                 # NEW — realtime publication + transition RPCs
│
└── src/
    ├── lib/
    │   ├── idb/
    │   │   ├── staff-db.ts                            # NEW — openDB, StaffDB schema
    │   │   ├── orders.ts                              # NEW — idb CRUD for orders
    │   │   ├── service-requests.ts                    # NEW — idb CRUD for service_requests
    │   │   └── pending-actions.ts                     # NEW — offline mutation queue
    │   ├── sounds/
    │   │   └── alert.ts                               # NEW — Web Audio API chime
    │   └── staff-context.ts                           # NEW — getStaffContext() server helper
    │
    ├── hooks/
    │   ├── use-online-status.ts                       # NEW
    │   ├── use-sound-alert.ts                         # NEW
    │   ├── use-tab-flash.ts                           # NEW
    │   ├── use-realtime-channel.ts                    # NEW
    │   ├── use-order-queue.ts                         # NEW
    │   └── use-service-requests.ts                    # NEW
    │
    ├── messages/
    │   ├── en.json                                    # MODIFIED — add kitchen + waiter namespaces
    │   ├── fr.json                                    # MODIFIED
    │   └── ar-MA.json                                 # MODIFIED
    │
    └── app/
        └── [locale]/
            ├── kitchen/
            │   ├── layout.tsx                         # NEW — server guard (kitchen | owner)
            │   ├── page.tsx                           # NEW — server SSR seed
            │   ├── _kds-board.tsx                     # NEW — client KDS Kanban
            │   ├── _order-card.tsx                    # NEW — client order card
            │   └── actions.ts                         # NEW — 'use server' status update
            │
            ├── waiter/
            │   ├── layout.tsx                         # NEW — server guard (waiter | owner)
            │   ├── page.tsx                           # NEW — server SSR seed
            │   ├── _waiter-board.tsx                  # NEW — client two-panel board
            │   ├── _service-card.tsx                  # NEW — client service request card
            │   ├── _ready-card.tsx                    # NEW — client ready-to-serve card
            │   └── actions.ts                         # NEW — 'use server' status updates
            │
            └── dashboard/
                ├── _components/
                │   └── sidebar.tsx                    # MODIFIED — add Kitchen View + Waiter View links
                ├── _live-counters.tsx                 # NEW — client realtime counters for overview
                └── page.tsx                           # MODIFIED — embed live counters
```

---

## Task 1: Install `idb`

**Files:** `package.json` (modified by npm)

- [ ] **Step 1: Install idb**

```bash
npm install idb@^8.0.2
```

- [ ] **Step 2: Commit**

```
git add package.json package-lock.json
git commit -m "chore: add idb for offline staff queue"
```

---

## Task 2: Schema migration — Realtime publication + transition RPCs

**Files:**
- `supabase/migrations/0007_phase4_staff_realtime.sql` (new)

- [ ] **Step 1: Create migration file**

```sql
-- ============================================================
-- Phase 4: Staff Realtime + Status Transition RPCs
-- ============================================================

-- Enable Realtime for staff dashboards.
-- Members already have SELECT access via existing RLS policies
-- (members_read_orders, members_read_service_requests).
-- Supabase Realtime uses those same policies to filter broadcasts.
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.service_requests;

-- ─── update_order_status ─────────────────────────────────────
-- Validates the state-machine transition, updates the row, and
-- populates the relevant timestamp field atomically.
-- Valid transitions:
--   pending → acknowledged | cancelled
--   acknowledged → preparing | cancelled
--   preparing → ready | cancelled
--   ready → served | cancelled
CREATE OR REPLACE FUNCTION public.update_order_status(
  p_order_id  UUID,
  p_new_status TEXT
)
RETURNS public.orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
  v_now   TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
    AND restaurant_id IN (SELECT public.get_my_restaurant_ids());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or access denied';
  END IF;

  IF NOT (
    (v_order.status = 'pending'      AND p_new_status IN ('acknowledged', 'cancelled')) OR
    (v_order.status = 'acknowledged' AND p_new_status IN ('preparing',    'cancelled')) OR
    (v_order.status = 'preparing'    AND p_new_status IN ('ready',        'cancelled')) OR
    (v_order.status = 'ready'        AND p_new_status IN ('served',       'cancelled'))
  ) THEN
    RAISE EXCEPTION 'Invalid transition: % → %', v_order.status, p_new_status;
  END IF;

  UPDATE public.orders SET
    status          = p_new_status,
    acknowledged_at = CASE WHEN p_new_status = 'acknowledged' THEN v_now ELSE acknowledged_at END,
    ready_at        = CASE WHEN p_new_status = 'ready'        THEN v_now ELSE ready_at        END,
    served_at       = CASE WHEN p_new_status = 'served'       THEN v_now ELSE served_at       END,
    cancelled_at    = CASE WHEN p_new_status = 'cancelled'    THEN v_now ELSE cancelled_at    END
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_order_status(UUID, TEXT) TO authenticated;

-- ─── update_service_request_status ───────────────────────────
-- Valid transitions:
--   open → acknowledged | resolved
--   acknowledged → resolved
CREATE OR REPLACE FUNCTION public.update_service_request_status(
  p_request_id UUID,
  p_new_status TEXT
)
RETURNS public.service_requests LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_req public.service_requests;
  v_now TIMESTAMPTZ := NOW();
BEGIN
  SELECT * INTO v_req
  FROM public.service_requests
  WHERE id = p_request_id
    AND restaurant_id IN (SELECT public.get_my_restaurant_ids());

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Service request not found or access denied';
  END IF;

  IF NOT (
    (v_req.status = 'open'         AND p_new_status IN ('acknowledged', 'resolved')) OR
    (v_req.status = 'acknowledged' AND p_new_status = 'resolved')
  ) THEN
    RAISE EXCEPTION 'Invalid transition: % → %', v_req.status, p_new_status;
  END IF;

  UPDATE public.service_requests SET
    status          = p_new_status,
    acknowledged_at = CASE WHEN p_new_status = 'acknowledged' THEN v_now ELSE acknowledged_at END,
    resolved_at     = CASE WHEN p_new_status = 'resolved'     THEN v_now ELSE resolved_at     END
  WHERE id = p_request_id
  RETURNING * INTO v_req;

  RETURN v_req;
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_service_request_status(UUID, TEXT) TO authenticated;
```

- [ ] **Step 2: Apply the migration**

Apply via Supabase CLI:
```bash
npx supabase db push
```
Or paste into the SQL editor at https://supabase.com/dashboard/project/rgehwmaqzcghufkbzgia/sql/new

- [ ] **Step 3: Commit**

```
git add supabase/migrations/0007_phase4_staff_realtime.sql
git commit -m "feat(db): realtime publication + order/service-request transition RPCs"
```

---

## Task 3: idb layer

**Files:**
- `src/lib/idb/staff-db.ts` (new)
- `src/lib/idb/orders.ts` (new)
- `src/lib/idb/service-requests.ts` (new)
- `src/lib/idb/pending-actions.ts` (new)

- [ ] **Step 1: `src/lib/idb/staff-db.ts`**

```typescript
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
type ServiceRequest = Tables<'service_requests'>

export type OrderWithItems = Order & { order_items: OrderItem[] }

export interface PendingAction {
  key?: number
  type: 'update_order_status' | 'update_service_request_status'
  id: string
  newStatus: string
  ts: number
}

interface StaffDB extends DBSchema {
  orders: {
    key: string
    value: OrderWithItems
    indexes: { 'by-restaurant': string }
  }
  serviceRequests: {
    key: string
    value: ServiceRequest
    indexes: { 'by-restaurant': string }
  }
  pendingActions: {
    key: number
    value: PendingAction
  }
}

let _db: Promise<IDBPDatabase<StaffDB>> | null = null

export function getStaffDB(): Promise<IDBPDatabase<StaffDB>> {
  if (!_db) {
    _db = openDB<StaffDB>('scaneat-staff', 1, {
      upgrade(db) {
        const orders = db.createObjectStore('orders', { keyPath: 'id' })
        orders.createIndex('by-restaurant', 'restaurant_id')
        const reqs = db.createObjectStore('serviceRequests', { keyPath: 'id' })
        reqs.createIndex('by-restaurant', 'restaurant_id')
        db.createObjectStore('pendingActions', { keyPath: 'key', autoIncrement: true })
      },
    })
  }
  return _db
}
```

- [ ] **Step 2: `src/lib/idb/orders.ts`**

```typescript
import { getStaffDB, type OrderWithItems } from './staff-db'

export async function getActiveOrders(restaurantId: string): Promise<OrderWithItems[]> {
  try {
    const db = await getStaffDB()
    const all = await db.getAllFromIndex('orders', 'by-restaurant', restaurantId)
    return all.filter(o => o.status !== 'served' && o.status !== 'cancelled')
  } catch {
    return []
  }
}

export async function putOrders(orders: OrderWithItems[]): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('orders', 'readwrite')
    await Promise.all(orders.map(o => tx.store.put(o)))
    await tx.done
  } catch {}
}

export async function patchOrderStatus(orderId: string, newStatus: string): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('orders', 'readwrite')
    const order = await tx.store.get(orderId)
    if (order) await tx.store.put({ ...order, status: newStatus })
    await tx.done
  } catch {}
}

export async function removeOrder(orderId: string): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.delete('orders', orderId)
  } catch {}
}
```

- [ ] **Step 3: `src/lib/idb/service-requests.ts`**

```typescript
import { getStaffDB } from './staff-db'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'>

export async function getOpenServiceRequests(restaurantId: string): Promise<ServiceRequest[]> {
  try {
    const db = await getStaffDB()
    const all = await db.getAllFromIndex('serviceRequests', 'by-restaurant', restaurantId)
    return all.filter(r => r.status !== 'resolved')
  } catch {
    return []
  }
}

export async function putServiceRequests(requests: ServiceRequest[]): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('serviceRequests', 'readwrite')
    await Promise.all(requests.map(r => tx.store.put(r)))
    await tx.done
  } catch {}
}

export async function patchRequestStatus(requestId: string, newStatus: string): Promise<void> {
  try {
    const db = await getStaffDB()
    const tx = db.transaction('serviceRequests', 'readwrite')
    const req = await tx.store.get(requestId)
    if (req) await tx.store.put({ ...req, status: newStatus })
    await tx.done
  } catch {}
}

export async function removeServiceRequest(requestId: string): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.delete('serviceRequests', requestId)
  } catch {}
}
```

- [ ] **Step 4: `src/lib/idb/pending-actions.ts`**

```typescript
import { getStaffDB, type PendingAction } from './staff-db'

export async function enqueuePendingAction(action: Omit<PendingAction, 'key'>): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.add('pendingActions', action as PendingAction)
  } catch {}
}

export async function getAllPendingActions(): Promise<PendingAction[]> {
  try {
    const db = await getStaffDB()
    return db.getAll('pendingActions')
  } catch {
    return []
  }
}

export async function clearPendingAction(key: number): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.delete('pendingActions', key)
  } catch {}
}

export async function clearAllPendingActions(): Promise<void> {
  try {
    const db = await getStaffDB()
    await db.clear('pendingActions')
  } catch {}
}
```

- [ ] **Step 5: Commit**

```
git add src/lib/idb/
git commit -m "feat: idb layer for staff offline queue (orders, service-requests, pending-actions)"
```

---

## Task 4: Shared hooks + sound utility

**Files:**
- `src/lib/sounds/alert.ts` (new)
- `src/hooks/use-online-status.ts` (new)
- `src/hooks/use-sound-alert.ts` (new)
- `src/hooks/use-tab-flash.ts` (new)
- `src/hooks/use-realtime-channel.ts` (new)
- `src/hooks/use-order-queue.ts` (new)
- `src/hooks/use-service-requests.ts` (new)

- [ ] **Step 1: `src/lib/sounds/alert.ts`**

```typescript
// Two-tone chime via Web Audio API — no binary asset required.
export function playChime(ctx: AudioContext): void {
  const tones = [880, 1100]
  tones.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.value = freq
    const t = ctx.currentTime + i * 0.18
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.25, t + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45)
    osc.start(t)
    osc.stop(t + 0.45)
  })
}
```

- [ ] **Step 2: `src/hooks/use-online-status.ts`**

```typescript
'use client'

import { useEffect, useState } from 'react'

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}
```

- [ ] **Step 3: `src/hooks/use-sound-alert.ts`**

```typescript
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { playChime } from '@/lib/sounds/alert'

export function useSoundAlert() {
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return localStorage.getItem('staff_sound') !== 'false'
  })
  const ctxRef = useRef<AudioContext | null>(null)

  // Browsers require a user gesture before AudioContext produces sound.
  // Resume on any interaction so the first alert isn't silently dropped.
  useEffect(() => {
    const resume = () => ctxRef.current?.state === 'suspended' && ctxRef.current.resume()
    window.addEventListener('pointerdown', resume)
    window.addEventListener('keydown', resume)
    return () => {
      window.removeEventListener('pointerdown', resume)
      window.removeEventListener('keydown', resume)
    }
  }, [])

  const playAlert = useCallback(() => {
    if (!enabled) return
    try {
      if (!ctxRef.current) ctxRef.current = new AudioContext()
      playChime(ctxRef.current)
    } catch {}
  }, [enabled])

  const toggleSound = useCallback(() => {
    setEnabled(prev => {
      const next = !prev
      localStorage.setItem('staff_sound', String(next))
      return next
    })
  }, [])

  return { soundEnabled: enabled, playAlert, toggleSound }
}
```

- [ ] **Step 4: `src/hooks/use-tab-flash.ts`**

```typescript
'use client'

import { useEffect } from 'react'

export function useTabFlash(message: string, active: boolean): void {
  useEffect(() => {
    if (!active) return
    const original = document.title
    let toggled = false
    const interval = setInterval(() => {
      document.title = toggled ? original : message
      toggled = !toggled
    }, 1000)
    const stopOnFocus = () => {
      clearInterval(interval)
      document.title = original
    }
    window.addEventListener('focus', stopOnFocus, { once: true })
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', stopOnFocus)
      document.title = original
    }
  }, [active, message])
}
```

- [ ] **Step 5: `src/hooks/use-realtime-channel.ts`**

```typescript
'use client'

import { useEffect, useRef } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

type TableName = 'orders' | 'order_items' | 'service_requests'

interface ChannelEvent {
  table: TableName
  filter: string
  onInsert?: (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => void
  onUpdate?: (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => void
  onDelete?: (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => void
}

export function useRealtimeChannel(channelName: string, events: ChannelEvent[]): void {
  const supabase = createBrowserClient()
  const eventsRef = useRef(events)
  eventsRef.current = events

  useEffect(() => {
    let channel = supabase.channel(channelName)
    for (const ev of eventsRef.current) {
      if (ev.onInsert) {
        channel = channel.on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: ev.table, filter: ev.filter },
          ev.onInsert
        )
      }
      if (ev.onUpdate) {
        channel = channel.on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: ev.table, filter: ev.filter },
          ev.onUpdate
        )
      }
      if (ev.onDelete) {
        channel = channel.on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table: ev.table, filter: ev.filter },
          ev.onDelete
        )
      }
    }
    channel.subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [channelName, supabase])
}
```

- [ ] **Step 6: `src/hooks/use-order-queue.ts`**

```typescript
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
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
  serverUpdateStatus: (orderId: string, newStatus: string) => Promise<{ error?: string }>
) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders)
  const knownIds = useRef(new Set(initialOrders.map(o => o.id)))
  const { playAlert } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const supabase = createBrowserClient()

  // Seed from idb on mount (renders stale cache instantly while SSR data loads)
  useEffect(() => {
    getActiveOrders(restaurantId).then(cached => {
      if (cached.length > 0) setOrders(cached)
    })
  }, [restaurantId])

  // Keep idb in sync whenever state changes
  useEffect(() => {
    putOrders(orders)
  }, [orders])

  // Realtime subscription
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
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter },
        payload => {
          const updated = payload.new as Order
          setOrders(prev => {
            const next = prev
              .map(o => (o.id === updated.id ? { ...o, ...updated } : o))
              .filter(o => isActive(o.status))
            return next
          })
          if (!isActive(updated.status)) removeOrder(updated.id)
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, supabase, playAlert])

  // Replay pending actions when back online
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
      // Optimistic
      setOrders(prev =>
        prev
          .map(o => (o.id === orderId ? { ...o, status: newStatus } : o))
          .filter(o => isActive(o.status))
      )
      await idbPatch(orderId, newStatus)
      if (!isActive(newStatus)) removeOrder(orderId)

      if (!isOnline) {
        await enqueuePendingAction({ type: 'update_order_status', id: orderId, newStatus, ts: Date.now() })
        return
      }
      const result = await serverUpdateStatus(orderId, newStatus)
      if (result.error) {
        // On error, re-fetch to restore server truth
        const { data } = await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('restaurant_id', restaurantId)
          .in('status', ACTIVE)
          .order('created_at', { ascending: true })
        if (data) setOrders(data as OrderWithItems[])
      }
    },
    [isOnline, restaurantId, serverUpdateStatus, supabase]
  )

  return { orders, updateStatus }
}
```

- [ ] **Step 7: `src/hooks/use-service-requests.ts`**

```typescript
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
import {
  getOpenServiceRequests,
  putServiceRequests,
  patchRequestStatus as idbPatch,
  removeServiceRequest,
} from '@/lib/idb/service-requests'
import {
  enqueuePendingAction,
  getAllPendingActions,
  clearPendingAction,
} from '@/lib/idb/pending-actions'
import { useSoundAlert } from './use-sound-alert'
import { useOnlineStatus } from './use-online-status'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'>
const OPEN = ['open', 'acknowledged'] as const

export function useServiceRequests(
  restaurantId: string,
  initialRequests: ServiceRequest[],
  serverUpdateStatus: (requestId: string, newStatus: string) => Promise<{ error?: string }>
) {
  const [requests, setRequests] = useState<ServiceRequest[]>(initialRequests)
  const knownIds = useRef(new Set(initialRequests.map(r => r.id)))
  const { playAlert } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const supabase = createBrowserClient()

  useEffect(() => {
    getOpenServiceRequests(restaurantId).then(cached => {
      if (cached.length > 0) setRequests(cached)
    })
  }, [restaurantId])

  useEffect(() => {
    putServiceRequests(requests)
  }, [requests])

  useEffect(() => {
    const filter = `restaurant_id=eq.${restaurantId}`
    const channel = supabase
      .channel(`waiter:${restaurantId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'service_requests', filter },
        payload => {
          const req = payload.new as ServiceRequest
          setRequests(prev => {
            if (prev.find(r => r.id === req.id)) return prev
            return [...prev, req]
          })
          if (!knownIds.current.has(req.id)) {
            knownIds.current.add(req.id)
            playAlert()
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'service_requests', filter },
        payload => {
          const updated = payload.new as ServiceRequest
          setRequests(prev =>
            prev
              .map(r => (r.id === updated.id ? updated : r))
              .filter(r => r.status !== 'resolved')
          )
          if (updated.status === 'resolved') removeServiceRequest(updated.id)
        }
      )
      // Also alert when an order becomes 'ready' (waiter needs to pick it up)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter },
        payload => {
          const updated = payload.new as Tables<'orders'>
          if (updated.status === 'ready' && !knownIds.current.has(`ready:${updated.id}`)) {
            knownIds.current.add(`ready:${updated.id}`)
            playAlert()
          }
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, supabase, playAlert])

  useEffect(() => {
    if (!isOnline) return
    getAllPendingActions().then(async pending => {
      for (const action of pending) {
        if (action.type !== 'update_service_request_status') continue
        const result = await serverUpdateStatus(action.id, action.newStatus)
        if (!result.error && action.key != null) await clearPendingAction(action.key)
      }
    })
  }, [isOnline, serverUpdateStatus])

  const updateStatus = useCallback(
    async (requestId: string, newStatus: string) => {
      setRequests(prev =>
        prev
          .map(r => (r.id === requestId ? { ...r, status: newStatus } : r))
          .filter(r => r.status !== 'resolved')
      )
      await idbPatch(requestId, newStatus)
      if (newStatus === 'resolved') removeServiceRequest(requestId)

      if (!isOnline) {
        await enqueuePendingAction({
          type: 'update_service_request_status',
          id: requestId,
          newStatus,
          ts: Date.now(),
        })
        return
      }
      const result = await serverUpdateStatus(requestId, newStatus)
      if (result.error) {
        const { data } = await supabase
          .from('service_requests')
          .select('*')
          .eq('restaurant_id', restaurantId)
          .in('status', OPEN)
          .order('created_at', { ascending: true })
        if (data) setRequests(data)
      }
    },
    [isOnline, restaurantId, serverUpdateStatus, supabase]
  )

  return { requests, updateStatus }
}
```

- [ ] **Step 8: Commit**

```
git add src/lib/sounds/ src/hooks/
git commit -m "feat: shared hooks — realtime, idb sync, sound alert, online status, order queue, service requests"
```

---

## Task 5: Staff context helper

**Files:**
- `src/lib/staff-context.ts` (new)

- [ ] **Step 1: Create `src/lib/staff-context.ts`**

```typescript
import { createClient } from '@/lib/supabase/server'
import type { Tables } from '@/types/database'

type MemberRole = Tables<'restaurant_members'>['role']

export interface StaffContext {
  userId: string
  userEmail: string
  role: MemberRole
  restaurantId: string
  restaurantName: string
}

export async function getStaffContext(): Promise<StaffContext | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('restaurant_members')
    .select('role, restaurant_id, restaurants(name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!data) return null

  const restaurant = data.restaurants as { name: string } | null
  return {
    userId: user.id,
    userEmail: user.email ?? '',
    role: data.role,
    restaurantId: data.restaurant_id,
    restaurantName: restaurant?.name ?? '',
  }
}
```

- [ ] **Step 2: Commit**

```
git add src/lib/staff-context.ts
git commit -m "feat: getStaffContext() server helper for kitchen/waiter layouts"
```

---

## Task 6: Translations

**Files:**
- `messages/en.json` (modified — add `kitchen` + `waiter` top-level keys)
- `messages/fr.json` (modified)
- `messages/ar-MA.json` (modified)

- [ ] **Step 1: Add to `messages/en.json`**

Merge these keys into the existing JSON object:

```json
"kitchen": {
  "title": "Kitchen",
  "columns": {
    "pending": "New",
    "acknowledged": "Acknowledged",
    "preparing": "Preparing",
    "ready": "Ready"
  },
  "actions": {
    "acknowledge": "Acknowledge",
    "startPreparing": "Start preparing",
    "markReady": "Mark ready",
    "cancel": "Cancel order",
    "waitingWaiter": "Waiting for waiter"
  },
  "card": {
    "table": "Table",
    "note": "Note",
    "items": "items",
    "item": "item"
  },
  "elapsed": {
    "justNow": "Just now",
    "minutesAgo": "{n}m ago"
  },
  "sound": {
    "on": "Sound on",
    "off": "Sound off"
  },
  "offline": "Offline — changes queued",
  "noOrders": "No active orders"
},
"waiter": {
  "title": "Waiter",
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

- [ ] **Step 2: Add to `messages/fr.json`**

```json
"kitchen": {
  "title": "Cuisine",
  "columns": {
    "pending": "Nouveaux",
    "acknowledged": "Confirmés",
    "preparing": "En préparation",
    "ready": "Prêts"
  },
  "actions": {
    "acknowledge": "Confirmer",
    "startPreparing": "Commencer",
    "markReady": "Marquer prêt",
    "cancel": "Annuler la commande",
    "waitingWaiter": "En attente du serveur"
  },
  "card": {
    "table": "Table",
    "note": "Note",
    "items": "articles",
    "item": "article"
  },
  "elapsed": {
    "justNow": "À l'instant",
    "minutesAgo": "il y a {n}min"
  },
  "sound": {
    "on": "Son activé",
    "off": "Son désactivé"
  },
  "offline": "Hors ligne — modifications en attente",
  "noOrders": "Aucune commande active"
},
"waiter": {
  "title": "Service",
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

- [ ] **Step 3: Add to `messages/ar-MA.json`**

```json
"kitchen": {
  "title": "المطبخ",
  "columns": {
    "pending": "جديد",
    "acknowledged": "مؤكد",
    "preparing": "قيد التحضير",
    "ready": "جاهز"
  },
  "actions": {
    "acknowledge": "تأكيد",
    "startPreparing": "بدء التحضير",
    "markReady": "تحديد كجاهز",
    "cancel": "إلغاء الطلب",
    "waitingWaiter": "في انتظار النادل"
  },
  "card": {
    "table": "طاولة",
    "note": "ملاحظة",
    "items": "عناصر",
    "item": "عنصر"
  },
  "elapsed": {
    "justNow": "الآن",
    "minutesAgo": "منذ {n} دقيقة"
  },
  "sound": {
    "on": "الصوت مفعّل",
    "off": "الصوت مغلق"
  },
  "offline": "غير متصل — التغييرات في الانتظار",
  "noOrders": "لا توجد طلبات نشطة"
},
"waiter": {
  "title": "الخدمة",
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

```
git add messages/
git commit -m "feat(i18n): kitchen + waiter translation keys (en, fr, ar-MA)"
```

---

## Task 7: Kitchen route — layout, page, actions

**Files:**
- `src/app/[locale]/kitchen/layout.tsx` (new)
- `src/app/[locale]/kitchen/page.tsx` (new)
- `src/app/[locale]/kitchen/actions.ts` (new)

- [ ] **Step 1: `src/app/[locale]/kitchen/layout.tsx`**

```typescript
import { redirect } from 'next/navigation'
import { Bell, BellOff, Wifi, WifiOff } from 'lucide-react'
import { getStaffContext } from '@/lib/staff-context'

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
      <header className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-lg font-bold text-fg">
            Scan<span className="text-accent">Eat</span>
          </span>
          <span className="text-sm text-fg-muted">{ctx.restaurantName}</span>
          <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-xs font-medium text-accent">
            Kitchen
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Sound toggle and online badge are rendered client-side in the board */}
        </div>
      </header>
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  )
}
```

- [ ] **Step 2: `src/app/[locale]/kitchen/actions.ts`**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'

export async function updateOrderStatusAction(
  orderId: string,
  newStatus: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_order_status', {
    p_order_id: orderId,
    p_new_status: newStatus,
  })
  if (error) return { error: error.message }
  return {}
}
```

- [ ] **Step 3: `src/app/[locale]/kitchen/page.tsx`**

```typescript
import { createClient } from '@/lib/supabase/server'
import { getStaffContext } from '@/lib/staff-context'
import { redirect } from 'next/navigation'
import { KDSBoard } from './_kds-board'
import { updateOrderStatusAction } from './actions'
import type { Tables } from '@/types/database'

type OrderWithItems = Tables<'orders'> & { order_items: Tables<'order_items'>[] }

const ACTIVE_STATUSES = ['pending', 'acknowledged', 'preparing', 'ready']

export default async function KitchenPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()
  if (!ctx) redirect(`/${locale}/sign-in`)

  const supabase = await createClient()
  const { data: orders } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('restaurant_id', ctx.restaurantId)
    .in('status', ACTIVE_STATUSES)
    .order('created_at', { ascending: true })

  return (
    <KDSBoard
      restaurantId={ctx.restaurantId}
      initialOrders={(orders ?? []) as OrderWithItems[]}
      locale={locale}
      updateOrderStatus={updateOrderStatusAction}
    />
  )
}
```

- [ ] **Step 4: Commit**

```
git add src/app/\[locale\]/kitchen/layout.tsx src/app/\[locale\]/kitchen/page.tsx src/app/\[locale\]/kitchen/actions.ts
git commit -m "feat(kitchen): layout guard + SSR page + updateOrderStatus server action"
```

---

## Task 8: Kitchen KDS board + order card

**Files:**
- `src/app/[locale]/kitchen/_order-card.tsx` (new)
- `src/app/[locale]/kitchen/_kds-board.tsx` (new)

- [ ] **Step 1: `src/app/[locale]/kitchen/_order-card.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
export type OrderWithItems = Order & { order_items: OrderItem[] }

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
    const name = typeof item.name === 'object' && item.name !== null
      ? ((item.name as Record<string, string>)[locale] ??
         Object.values(item.name as Record<string, string>)[0] ??
         'Item')
      : String(item.name)
    return `${item.quantity}× ${name}`
  })

  return (
    <div
      className={`rounded-lg border-2 p-3 transition-shadow ${STATUS_COLORS[order.status] ?? 'border-border bg-surface'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-lg font-bold text-fg">#{order.order_number}</span>
        <span className={`text-xs font-medium ${warn ? 'text-danger' : 'text-fg-muted'}`}>
          {elapsed}
          {warn && ' ⚠'}
        </span>
      </div>

      <p className="mt-0.5 text-sm font-medium text-fg-muted">
        Table {/* table name resolved by parent */}
      </p>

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
```

- [ ] **Step 2: `src/app/[locale]/kitchen/_kds-board.tsx`**

```typescript
'use client'

import { Bell, BellOff, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useOrderQueue } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
import { OrderCard } from './_order-card'
import type { OrderWithItems } from './_order-card'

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
  const { orders, updateStatus } = useOrderQueue(restaurantId, initialOrders, updateOrderStatus)
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()

  const pendingCount = orders.filter(o => o.status === 'pending').length
  useTabFlash(`(${pendingCount}) New orders!`, pendingCount > 0)

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header: sound toggle + online badge */}
      <div className="flex shrink-0 items-center justify-end gap-3 border-b border-border px-4 py-2">
        {!isOnline && (
          <span className="flex items-center gap-1 rounded bg-warning-subtle px-2 py-0.5 text-xs text-warning">
            <WifiOff className="h-3 w-3" />
            Offline — changes queued
          </span>
        )}
        {isOnline && (
          <span className="flex items-center gap-1 text-xs text-success">
            <Wifi className="h-3 w-3" />
            Live
          </span>
        )}
        <Button variant="ghost" size="icon" onClick={toggleSound} title={soundEnabled ? 'Mute alerts' : 'Enable alerts'}>
          {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </Button>
      </div>

      {/* 4-column Kanban */}
      <div className="grid flex-1 grid-cols-4 divide-x divide-border overflow-hidden">
        {COLUMNS.map(col => {
          const colOrders = orders.filter(o => o.status === col.status)
          return (
            <div key={col.status} className="flex flex-col overflow-hidden">
              {/* Column header */}
              <div className="flex shrink-0 items-center justify-between bg-surface px-3 py-2">
                <span className="text-sm font-semibold text-fg">{col.label}</span>
                {colOrders.length > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                    {colOrders.length}
                  </span>
                )}
              </div>
              {/* Column body */}
              <div className="flex-1 space-y-2 overflow-y-auto p-2">
                {colOrders.length === 0 ? (
                  <p className="py-8 text-center text-sm text-fg-muted">—</p>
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

- [ ] **Step 3: Commit**

```
git add src/app/\[locale\]/kitchen/
git commit -m "feat(kitchen): KDS board with 4-column Kanban, order cards, sound + online badge"
```

---

## Task 9: Waiter route — layout, page, actions

**Files:**
- `src/app/[locale]/waiter/layout.tsx` (new)
- `src/app/[locale]/waiter/page.tsx` (new)
- `src/app/[locale]/waiter/actions.ts` (new)

- [ ] **Step 1: `src/app/[locale]/waiter/layout.tsx`**

```typescript
import { redirect } from 'next/navigation'
import { getStaffContext } from '@/lib/staff-context'

export default async function WaiterLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()

  if (!ctx) redirect(`/${locale}/sign-in`)
  if (ctx.role === 'kitchen') redirect(`/${locale}/kitchen`)

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <header className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-lg font-bold text-fg">
            Scan<span className="text-accent">Eat</span>
          </span>
          <span className="text-sm text-fg-muted">{ctx.restaurantName}</span>
          <span className="rounded-full bg-success-subtle px-2 py-0.5 text-xs font-medium text-success">
            Service
          </span>
        </div>
      </header>
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  )
}
```

- [ ] **Step 2: `src/app/[locale]/waiter/actions.ts`**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'

export async function updateServiceRequestStatusAction(
  requestId: string,
  newStatus: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_service_request_status', {
    p_request_id: requestId,
    p_new_status: newStatus,
  })
  if (error) return { error: error.message }
  return {}
}

export async function updateOrderStatusForWaiterAction(
  orderId: string,
  newStatus: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('update_order_status', {
    p_order_id: orderId,
    p_new_status: newStatus,
  })
  if (error) return { error: error.message }
  return {}
}
```

- [ ] **Step 3: `src/app/[locale]/waiter/page.tsx`**

```typescript
import { createClient } from '@/lib/supabase/server'
import { getStaffContext } from '@/lib/staff-context'
import { redirect } from 'next/navigation'
import { WaiterBoard } from './_waiter-board'
import {
  updateServiceRequestStatusAction,
  updateOrderStatusForWaiterAction,
} from './actions'
import type { Tables } from '@/types/database'

export default async function WaiterPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()
  if (!ctx) redirect(`/${locale}/sign-in`)

  const supabase = await createClient()

  const [{ data: requests }, { data: readyOrders }] = await Promise.all([
    supabase
      .from('service_requests')
      .select('*')
      .eq('restaurant_id', ctx.restaurantId)
      .in('status', ['open', 'acknowledged'])
      .order('created_at', { ascending: true }),
    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('restaurant_id', ctx.restaurantId)
      .eq('status', 'ready')
      .order('ready_at', { ascending: true }),
  ])

  return (
    <WaiterBoard
      restaurantId={ctx.restaurantId}
      initialRequests={(requests ?? []) as Tables<'service_requests'>[]}
      initialReadyOrders={(readyOrders ?? []) as (Tables<'orders'> & { order_items: Tables<'order_items'>[] })[]}
      locale={locale}
      updateServiceRequestStatus={updateServiceRequestStatusAction}
      updateOrderStatus={updateOrderStatusForWaiterAction}
    />
  )
}
```

- [ ] **Step 4: Commit**

```
git add src/app/\[locale\]/waiter/layout.tsx src/app/\[locale\]/waiter/page.tsx src/app/\[locale\]/waiter/actions.ts
git commit -m "feat(waiter): layout guard + SSR page + service-request + order server actions"
```

---

## Task 10: Waiter board + cards

**Files:**
- `src/app/[locale]/waiter/_service-card.tsx` (new)
- `src/app/[locale]/waiter/_ready-card.tsx` (new)
- `src/app/[locale]/waiter/_waiter-board.tsx` (new)

- [ ] **Step 1: `src/app/[locale]/waiter/_service-card.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { Bell, CreditCard, Droplets } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'>

const TYPE_ICONS = {
  call_waiter:   Bell,
  request_bill:  CreditCard,
  request_water: Droplets,
}

const TYPE_LABELS: Record<string, string> = {
  call_waiter:   'Call waiter',
  request_bill:  'Request bill',
  request_water: 'Request water',
}

const STATUS_COLORS: Record<string, string> = {
  open:         'border-warning bg-warning-subtle',
  acknowledged: 'border-border bg-surface',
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

interface Props {
  request: ServiceRequest
  onUpdate: (id: string, newStatus: string) => void
}

export function ServiceCard({ request, onUpdate }: Props) {
  const elapsed = useElapsed(request.created_at)
  const Icon = TYPE_ICONS[request.type as keyof typeof TYPE_ICONS] ?? Bell

  return (
    <div className={`rounded-lg border-2 p-3 ${STATUS_COLORS[request.status] ?? 'border-border bg-surface'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-fg-muted" />
          <span className="text-sm font-semibold text-fg">
            {TYPE_LABELS[request.type] ?? request.type}
          </span>
        </div>
        <span className="text-xs text-fg-muted">{elapsed}</span>
      </div>

      {request.note && (
        <p className="mt-1.5 text-xs text-fg-muted">📝 {request.note}</p>
      )}

      <div className="mt-3 flex gap-2">
        {request.status === 'open' && (
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            onClick={() => onUpdate(request.id, 'acknowledged')}
          >
            Acknowledge
          </Button>
        )}
        <Button
          size="sm"
          className="flex-1"
          onClick={() => onUpdate(request.id, 'resolved')}
        >
          Done ✓
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: `src/app/[locale]/waiter/_ready-card.tsx`**

```typescript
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
  locale: string
}

export function ReadyCard({ order, onServe, locale }: Props) {
  const elapsed = useElapsed(order.ready_at)
  const isLate = order.ready_at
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
```

- [ ] **Step 3: `src/app/[locale]/waiter/_waiter-board.tsx`**

```typescript
'use client'

import { Bell, BellOff, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useServiceRequests } from '@/hooks/use-service-requests'
import { useOrderQueue, type OrderWithItems } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
import { ServiceCard } from './_service-card'
import { ReadyCard } from './_ready-card'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'>

interface Props {
  restaurantId: string
  initialRequests: ServiceRequest[]
  initialReadyOrders: OrderWithItems[]
  locale: string
  updateServiceRequestStatus: (id: string, status: string) => Promise<{ error?: string }>
  updateOrderStatus: (id: string, status: string) => Promise<{ error?: string }>
}

export function WaiterBoard({
  restaurantId,
  initialRequests,
  initialReadyOrders,
  locale,
  updateServiceRequestStatus,
  updateOrderStatus,
}: Props) {
  const { requests, updateStatus: updateRequest } = useServiceRequests(
    restaurantId,
    initialRequests,
    updateServiceRequestStatus
  )
  const { orders, updateStatus: updateOrder } = useOrderQueue(
    restaurantId,
    initialReadyOrders,
    updateOrderStatus
  )
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()

  const readyOrders = orders.filter(o => o.status === 'ready')
  const alertCount = requests.filter(r => r.status === 'open').length + readyOrders.length
  useTabFlash(`(${alertCount}) Action needed!`, alertCount > 0)

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header */}
      <div className="flex shrink-0 items-center justify-end gap-3 border-b border-border px-4 py-2">
        {!isOnline ? (
          <span className="flex items-center gap-1 rounded bg-warning-subtle px-2 py-0.5 text-xs text-warning">
            <WifiOff className="h-3 w-3" />
            Offline — changes queued
          </span>
        ) : (
          <span className="flex items-center gap-1 text-xs text-success">
            <Wifi className="h-3 w-3" />
            Live
          </span>
        )}
        <Button variant="ghost" size="icon" onClick={toggleSound} title={soundEnabled ? 'Mute' : 'Enable sound'}>
          {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
        </Button>
      </div>

      {/* Two-panel layout */}
      <div className="grid flex-1 grid-cols-2 divide-x divide-border overflow-hidden">
        {/* Left: Service requests */}
        <div className="flex flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between bg-surface px-3 py-2">
            <span className="text-sm font-semibold text-fg">Service Requests</span>
            {requests.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-warning text-xs font-bold text-white">
                {requests.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {requests.length === 0 ? (
              <p className="py-8 text-center text-sm text-fg-muted">No pending requests</p>
            ) : (
              requests.map(r => (
                <ServiceCard key={r.id} request={r} onUpdate={updateRequest} />
              ))
            )}
          </div>
        </div>

        {/* Right: Ready to serve */}
        <div className="flex flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between bg-surface px-3 py-2">
            <span className="text-sm font-semibold text-fg">Ready to Serve</span>
            {readyOrders.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success text-xs font-bold text-white">
                {readyOrders.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {readyOrders.length === 0 ? (
              <p className="py-8 text-center text-sm text-fg-muted">No orders ready yet</p>
            ) : (
              readyOrders.map(o => (
                <ReadyCard
                  key={o.id}
                  order={o}
                  onServe={id => updateOrder(id, 'served')}
                  locale={locale}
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

- [ ] **Step 4: Commit**

```
git add src/app/\[locale\]/waiter/
git commit -m "feat(waiter): two-panel board — service request cards + ready-to-serve cards with sound + online badge"
```

---

## Task 11: Dashboard sidebar links + owner live counters

**Files:**
- `src/app/[locale]/dashboard/_components/sidebar.tsx` (modified)
- `src/app/[locale]/dashboard/_live-counters.tsx` (new)
- `src/app/[locale]/dashboard/page.tsx` (modified)

- [ ] **Step 1: Update `src/app/[locale]/dashboard/_components/sidebar.tsx`**

Add two new nav links below the existing entries. Import `ChefHat` and `ConciergeBell` from lucide.

Current nav section:
```tsx
<NavLink href={base}              icon={LayoutDashboard}  label="Overview" />
<NavLink href={`${base}/menu`}    icon={UtensilsCrossed}  label="Menu" />
<NavLink href={`${base}/tables`}  icon={QrCode}           label="Tables" />
<NavLink href={`${base}/staff`}   icon={Users}            label="Staff" />
<NavLink href={`${base}/settings`} icon={Settings}        label="Settings" />
```

Replace with:
```tsx
import { LayoutDashboard, UtensilsCrossed, QrCode, Users, Settings, ChefHat, ConciergeBell } from 'lucide-react'
// ...
<NavLink href={base}                           icon={LayoutDashboard}  label="Overview" />
<NavLink href={`${base}/menu`}                 icon={UtensilsCrossed}  label="Menu" />
<NavLink href={`${base}/tables`}               icon={QrCode}           label="Tables" />
<NavLink href={`${base}/staff`}                icon={Users}            label="Staff" />
<NavLink href={`${base}/settings`}             icon={Settings}         label="Settings" />
<div className="my-1 border-t border-border" />
<NavLink href={`/${locale}/kitchen`}           icon={ChefHat}          label="Kitchen view" />
<NavLink href={`/${locale}/waiter`}            icon={ConciergeBell}    label="Waiter view" />
```

- [ ] **Step 2: `src/app/[locale]/dashboard/_live-counters.tsx`**

```typescript
'use client'

import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'

interface Props {
  restaurantId: string
  initialPending: number
  initialOpenRequests: number
}

export function LiveCounters({ restaurantId, initialPending, initialOpenRequests }: Props) {
  const [pending, setPending] = useState(initialPending)
  const [openReqs, setOpenReqs] = useState(initialOpenRequests)
  const supabase = createBrowserClient()

  useEffect(() => {
    const filter = `restaurant_id=eq.${restaurantId}`
    const channel = supabase
      .channel(`dash-counters:${restaurantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter }, async () => {
        const { count } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .eq('restaurant_id', restaurantId)
          .eq('status', 'pending')
        setPending(count ?? 0)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests', filter }, async () => {
        const { count } = await supabase
          .from('service_requests')
          .select('*', { count: 'exact', head: true })
          .eq('restaurant_id', restaurantId)
          .in('status', ['open', 'acknowledged'])
        setOpenReqs(count ?? 0)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, supabase])

  return (
    <div className="flex gap-4">
      <div className="rounded-lg border border-border bg-surface px-4 py-3">
        <p className="text-xs text-fg-muted">Pending orders</p>
        <p className="mt-1 text-2xl font-bold text-fg">{pending}</p>
      </div>
      <div className="rounded-lg border border-border bg-surface px-4 py-3">
        <p className="text-xs text-fg-muted">Open service requests</p>
        <p className="mt-1 text-2xl font-bold text-fg">{openReqs}</p>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Update `src/app/[locale]/dashboard/page.tsx`**

Add the live counters section near the top of the overview page. Fetch the initial counts server-side:

```typescript
// At the top of the page server component, after getting the restaurant:
const [{ count: pendingCount }, { count: openReqCount }] = await Promise.all([
  supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('restaurant_id', restaurant.id)
    .eq('status', 'pending'),
  supabase
    .from('service_requests')
    .select('*', { count: 'exact', head: true })
    .eq('restaurant_id', restaurant.id)
    .in('status', ['open', 'acknowledged']),
])

// Then render in the JSX:
<LiveCounters
  restaurantId={restaurant.id}
  initialPending={pendingCount ?? 0}
  initialOpenRequests={openReqCount ?? 0}
/>
```

- [ ] **Step 4: Commit**

```
git add src/app/\[locale\]/dashboard/
git commit -m "feat(dashboard): kitchen/waiter sidebar links + live order/service-request counters"
```

---

## Verification

### Security checklist
- [ ] Both SECURITY DEFINER RPCs have `SET search_path = ''` and validate caller membership via `get_my_restaurant_ids()`
- [ ] No direct anon access to `orders` or `service_requests` — all writes go through authenticated RPCs
- [ ] Realtime subscriptions are RLS-gated (Supabase enforces the `members_read_orders` policy on broadcast)
- [ ] Kitchen and waiter layouts redirect unauthenticated users to sign-in; wrong-role users redirect to their correct route

### Functional smoke test
- [ ] Staff member (role=kitchen) invited and logs in → lands at `/[locale]/kitchen`
- [ ] Customer places order → kitchen board shows new card in "New" column with sound chime
- [ ] Advance through all 4 columns (New → Ack → Preparing → Ready) — timestamps appear in DB
- [ ] Waiter board shows card in "Ready to Serve" when kitchen marks ready; clicking "Mark served" removes it
- [ ] Customer requests "Call waiter" → waiter board shows service card with Bell icon; Acknowledge + Done work
- [ ] Disable wifi → make status update → re-enable → pending action flushes and DB reflects the change
- [ ] Owner visits `/kitchen` and `/waiter` — both work; dashboard sidebar shows the links
- [ ] Sound toggle persists across page reload (localStorage key `staff_sound`)
- [ ] Tab title flashes when pending orders > 0, clears on focus
- [ ] RTL locale (`ar-MA`) renders both dashboards correctly (logical utilities, no visual breakage)

### Premium feel
- [ ] Kanban columns pulse/highlight briefly when a new card enters (CSS transition on new card mount)
- [ ] Warning indicators (amber ⚠ / red ⚠) appear at correct thresholds (5m pending, 15m preparing, 5m ready)
- [ ] Online/offline badge transitions smoothly without layout shift
- [ ] Cards are legible at 1024px landscape (tablet) and usable at 375px portrait (phone fallback)

---

## What comes next (Phase 5)

- Role-based post-login redirect in `/api/auth/callback` (staff → `/kitchen` or `/waiter`)
- Receipt / order summary PDF export
- AI-generated menu item images (Fal.ai or OpenAI DALL·E)
- Push Notifications (PWA service worker) for staff when tab is closed
- Full-screen KDS mode + kitchen printer integration (ESC/POS)
- Multi-restaurant switcher for owners with multiple properties
- Daily metrics dashboard with charts (orders per hour, peak tables, avg prep time)
