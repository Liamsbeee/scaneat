# Phase 5B — Analytics Dashboard

## Goal
Give restaurant owners a clear historical view of their business — revenue trend, order volume, top-selling items, busiest hours — all from the existing `orders` / `order_items` data.

**Architecture:** One SECURITY DEFINER RPC (`get_restaurant_analytics`) returns all four data shapes in a single round-trip. A server page component fetches it and fans out to thin client chart components (Recharts). Period (7 / 30 / 90 days) is driven by a `?days=` URL search param so links are shareable and the server component handles filtering.

---

## Out of scope (deferred)
- Populating `daily_metrics` table via triggers/Edge Functions (existing table reserved for future pre-aggregation)
- CSV export, date-range picker, per-table breakdown
- Subscription gating (analytics visible to all owners in current build)

---

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Data source | Live query via SECURITY DEFINER RPC | `daily_metrics` table exists but is unpopulated; no trigger yet |
| Chart library | Recharts (`npm install recharts`) | Most widely used React chart lib, ships its own TS types, SSR-safe with `'use client'` |
| Color in SVG | Hardcode `#C9501C` in chart files | SVG presentation attributes can't resolve CSS custom properties; `var(--color-accent)` only works in CSS `style`, not `fill=""` attribute |
| Period selector | URL search param `?days=` | Server component reads it; links are bookmarkable; no client state needed |
| Cancelled orders | Excluded (`status <> 'cancelled'`) | Revenue figure should only count fulfilled orders |

---

## RPC shape returned

```ts
{
  summary: { total_orders: number; total_revenue: number; avg_order_value: number }
  daily:   Array<{ date: string; revenue: number; orders: number }>         // length = p_days
  top_items: Array<{ name: JsonB; qty: number; revenue: number }>           // top 5
  hourly:  Array<{ hour: number; orders: number }>                          // 0-23
}
```

---

## File changes

```
supabase/migrations/
  0010_analytics_rpc.sql                NEW — get_restaurant_analytics RPC

src/app/[locale]/dashboard/
  analytics/
    page.tsx                            NEW — server page; fetches RPC, renders layout
    _period-selector.tsx                NEW — client; 7/30/90 toggle via router.push
    _revenue-chart.tsx                  NEW — client; Recharts BarChart (revenue by day)
    _hourly-chart.tsx                   NEW — client; Recharts BarChart (orders by hour)
    _top-items.tsx                      NEW — server-renderable ranked list
  _components/
    sidebar.tsx                         MOD — add Analytics nav link
```

---

## Tasks

- [ ] **T1** — `0010_analytics_rpc.sql` — `get_restaurant_analytics(uuid, int)` RPC + grant
- [ ] **T2** — Install recharts (`npm install recharts`)
- [ ] **T3** — `_period-selector.tsx` — 7 / 30 / 90 client toggle
- [ ] **T4** — `_revenue-chart.tsx` + `_hourly-chart.tsx` — Recharts bar charts
- [ ] **T5** — `_top-items.tsx` — server-renderable top-5 items list
- [ ] **T6** — `analytics/page.tsx` — server page wiring everything together
- [ ] **T7** — `sidebar.tsx` — add Analytics nav link (`BarChart3` icon)
- [ ] **T8** — Apply migration + `npm run build`

---

## Verification

### Functional smoke test
1. `/fr/dashboard/analytics` loads without error (empty state if no orders) ✅
2. Period selector switches between 7 / 30 / 90 days ✅
3. Revenue chart shows a bar per day in selected range ✅
4. Top items list shows item names in display locale ✅
5. Hourly chart shows 24 bars ✅
6. Non-owner (kitchen / waiter) hitting `/dashboard/analytics` is rejected by layout guard ✅

### Security checklist
- RPC body checks `is_restaurant_owner` before any data access — returns error if not owner
- Grant only to `authenticated`, not `anon`
- No direct table access added — all data through the owner-gated RPC

---

## What comes next (Phase 5C)
- Full-screen KDS mode (kiosk / tablet button)
- PWA push notifications (service worker + Web Push)
