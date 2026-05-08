# Phase 5G — Waiter i18n + Order History Table Label

**Date:** 2026-05-08  
**Scope:** Two independent polish items with no new infrastructure.

---

## Feature A — Waiter board i18n

### Problem
`_waiter-board.tsx`, `_service-card.tsx`, and `_ready-card.tsx` all have hardcoded English strings. The `messages/en.json` already has a `waiter` namespace but the components never call `useTranslations`.

### What changes

**Message files** (`messages/en.json`, `fr.json`, `ar-MA.json`) — add missing keys under `waiter`:

| Key | en | fr | ar-MA |
|-----|----|----|-------|
| `live` | Live | En direct | مباشر |
| `offline` | Offline — changes queued | Hors ligne — modifications en attente | غير متصل — التغييرات في الانتظار |
| `sound.mute` | Mute alerts | Désactiver les alertes | كتم التنبيهات |
| `sound.enable` | Enable alerts | Activer les alertes | تفعيل التنبيهات |
| `push.enable` | Enable push notifications | Activer les notifications push | تفعيل الإشعارات |
| `push.disable` | Disable push notifications | Désactiver les notifications push | تعطيل الإشعارات |
| `elapsed.justNow` | Just now | À l'instant | الآن |
| `elapsed.minutesAgo` | {n}m ago | il y a {n}m | منذ {n}د |
| `elapsed.readyMinutesAgo` | Ready {n}m ago | Prêt il y a {n}m | جاهز منذ {n}د |
| `items` | items | articles | عناصر |
| `item` | item | article | عنصر |

Existing keys already in the file (no change needed): `serviceRequests`, `readyOrders`, `noRequests`, `noReadyOrders`, `requestTypes.*`, `actions.acknowledge`, `actions.done`, `actions.markServed`, `status.*`.

**Components** — each calls `useTranslations('waiter')` and replaces hardcoded strings:

- `_waiter-board.tsx` — sub-header labels, column headers, empty-state strings, button titles
- `_service-card.tsx` — `TYPE_LABELS` map replaced with `t('requestTypes.call_waiter')` etc., button labels, elapsed strings
- `_ready-card.tsx` — elapsed strings, item count suffix, "Mark served" button

### Constraints
- `_service-card.tsx` and `_ready-card.tsx` are `'use client'` components — `useTranslations` works directly, no prop threading needed.
- The `useElapsed` helper in each card returns a raw string today; refactor it to accept a `t` function and return the translated string.

---

## Feature B — Table label in order history

### Problem
`dashboard/orders/_orders-table.tsx` shows `order.tables?.label ?? '—'` as plain text, omitting `table_number`. KDS and waiter cards consistently show `{label} {table_number}` in an accent pill.

### What changes

**`dashboard/orders/actions.ts`**
- Select: `tables(label)` → `tables(label, table_number)`
- `OrderRow.tables` type: `{ label: string | null }` → `{ label: string | null; table_number: number }`

**`dashboard/orders/_orders-table.tsx`**
- Table cell: replace plain text with accent pill matching KDS/waiter style:
  ```tsx
  {order.tables
    ? <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-white">
        {order.tables.label} {order.tables.table_number}
      </span>
    : <span className="text-fg-muted">—</span>}
  ```

No migration required — `table_number` already exists on `tables`.

---

## Out of scope
- Edge Function / Database Webhook push (deferred — requires manual VAPID secret setup)
- Order history i18n (hardcoded status labels in `_orders-table.tsx` are English-only but low-priority)

---

## Verification
- Waiter board renders French and Arabic strings when locale is `fr` / `ar-MA`
- No hardcoded English strings remain in the three waiter components
- Order history "Table" column shows accent pill with label + number (e.g. "A 5")
- `npm run build` passes with no TypeScript errors
