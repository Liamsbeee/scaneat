# KDS Fullscreen Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Maximize2/Minimize2 toggle button to the KDS sub-header that enters/exits browser fullscreen on the kitchen display.

**Architecture:** A new `useFullscreen` hook encapsulates the Fullscreen API and `fullscreenchange` listener. `KDSBoard` consumes the hook and renders the toggle button next to the existing Bell button in the sub-header. No routing changes, no migrations, no new pages.

**Tech Stack:** Next.js 14 App Router, React hooks, Fullscreen API, lucide-react (Maximize2 / Minimize2 icons)

---

### Task 1: Create `use-fullscreen` hook

**Files:**
- Create: `src/hooks/use-fullscreen.ts`

- [ ] **Step 1: Create the hook file**

```typescript
'use client'

import { useCallback, useEffect, useState } from 'react'

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false)

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const toggle = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }, [])

  return { isFullscreen, toggle }
}
```

- [ ] **Step 2: Verify build passes with no type errors**

Run: `npm run build`
Expected: Build succeeds (or any pre-existing errors, but no new ones from this file).

- [ ] **Step 3: Commit**

```bash
git add src/hooks/use-fullscreen.ts
git commit -m "feat(kds): add useFullscreen hook"
```

---

### Task 2: Add fullscreen button to KDS sub-header

**Files:**
- Modify: `src/app/[locale]/kitchen/_kds-board.tsx`

The sub-header currently has: `[wifi status] [Bell/BellOff button]`
After change: `[wifi status] [Bell/BellOff button] [Maximize2/Minimize2 button]`

- [ ] **Step 1: Update `_kds-board.tsx`**

Replace the entire file content with:

```typescript
'use client'

import { Bell, BellOff, Maximize2, Minimize2, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFullscreen } from '@/hooks/use-fullscreen'
import { useOrderQueue } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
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
  const { orders, updateStatus } = useOrderQueue(restaurantId, initialOrders, updateOrderStatus)
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()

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
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-2"
          onClick={toggleSound}
          title={soundEnabled ? 'Mute alerts' : 'Enable alerts'}
        >
          {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 text-fg-muted" />}
        </Button>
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
              {/* Column header */}
              <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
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

- [ ] **Step 2: Verify build passes**

Run: `npm run build`
Expected: Build succeeds with no new type errors.

- [ ] **Step 3: Commit**

```bash
git add src/app/[locale]/kitchen/_kds-board.tsx
git commit -m "feat(kds): add fullscreen toggle button to sub-header"
```

---

### Task 3: Update memory

- [ ] **Step 1: Update project memory to mark Phase 5D complete**

In `C:\Users\ismai\.claude\projects\c--Users-ismai-Desktop-scaneat\memory\project_scaneat.md`, change the Phase 5D section from "designed, NOT yet implemented" to DONE, mirroring the style of other completed phases:

```markdown
**Phase 5D — KDS Fullscreen (2026-05-08):**
- `src/hooks/use-fullscreen.ts` — `useFullscreen()` hook: `{ isFullscreen, toggle }`, Fullscreen API + `fullscreenchange` listener
- KDS sub-header gains Maximize2/Minimize2 button (lucide-react) next to Bell — toggles browser fullscreen
- No migration, no new pages — 2 files, ~30 lines
- Plan: `docs/plans/2026-05-08-phase-5d-kds-fullscreen.md`
```

Also update the Phase 5E candidates section to remove "KDS fullscreen" if it was listed, and keep PWA push notifications as the next candidate.
