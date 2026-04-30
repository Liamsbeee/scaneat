# ScanEat — Phase 3: Public Menu + Customer Ordering

> **For agentic workers:** Use `superpowers:subagent-driven-development` to execute this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Customer scans a QR code on a table, lands on a fast, beautiful, mobile-first menu in the restaurant's language, browses items, places an order. Owner can create/manage tables and print QR codes from the dashboard. Service-request buttons let customers call a waiter, request the bill, or ask for water.

**Architecture:** A locale-agnostic public route `/menu/[qrToken]` calls the existing `get_menu_by_qr_token(uuid)` SECURITY DEFINER RPC for the entire bundled JSON (restaurant + table + categories + items). Two new SECURITY DEFINER RPCs grant anon controlled write access: `create_order(qr_token, items[], note)` and `create_service_request(qr_token, type, note)`. The middleware is patched to exclude `/menu/...` from next-intl rewriting. Customer locale is a UI switcher (default = `restaurant.default_locale`); cart state lives in React Context + `localStorage` (no new deps).

**Out of scope (deferred):**
- Realtime kitchen/waiter notifications → Phase 4
- Offline support / service worker / `idb` → Phase 4
- Receipt printing / payment integration → Phase 5+
- AI image generation → Phase 5
- Multi-table sessions, splitting bills → later

---

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Cart state | React Context + `useReducer` + `localStorage` | No new dep; small surface; the cart resets per-table anyway |
| QR rendering | `qrcode` package, SVG output | Already installed; scales for printing; small payload |
| Order number | Per-restaurant sequence via helper RPC | Owner-friendly numbers (1, 2, 3…) reset daily isn't needed yet |
| Public route locale | Locale-agnostic URL; UI switcher | The QR URL must be stable; locale is a customer preference |
| Order placement | SECURITY DEFINER RPC `create_order` | Anon needs to write but only via a vetted code path |
| Service requests | SECURITY DEFINER RPC `create_service_request` | Same constraint as orders |
| Tables route | New sidebar entry `/dashboard/tables` between Menu and Staff | Visible enough that owners discover it; not the first thing |
| QR print page | `/dashboard/tables/print` — printable via `window.print()` | No PDF dep; CSS print styles do the job |
| Order confirmation | Sticky page at `/menu/[qrToken]/order/[orderId]` | Customer keeps a URL they can refresh |

---

## File Structure (additions / modifications)

```
scaneat/
├── docs/plans/
│   └── 2026-04-30-phase-3-public-menu-ordering.md       # this file
│
├── supabase/migrations/
│   └── 0006_phase3_public_ordering.sql                   # create_order + create_service_request + next_order_number
│
└── src/
    ├── middleware.ts                                     # MODIFIED — exclude /menu/* from i18n matcher
    │
    ├── lib/
    │   ├── validations/
    │   │   ├── order.ts                                  # NEW
    │   │   └── service-request.ts                        # NEW
    │   ├── menu-locale.ts                                # NEW — pick best locale from JSONB (with fallback)
    │   └── qr.ts                                         # NEW — QR SVG generator helpers
    │
    ├── components/shared/
    │   └── localized-text.tsx                            # NEW — read JSONB.{locale} with fallback to default
    │
    └── app/
        ├── [locale]/
        │   └── dashboard/
        │       └── tables/                               # NEW — owner tables management
        │           ├── page.tsx                          # server — list tables, link to print
        │           ├── _table-list.tsx                   # client — drag to reorder is N/A for tables; just CRUD
        │           ├── _table-dialog.tsx                 # client — create/edit
        │           ├── _qr-preview.tsx                   # client — show QR for one table
        │           ├── actions.ts                        # server actions
        │           └── print/
        │               └── page.tsx                      # server — printable grid of QR codes
        │
        └── menu/                                          # NEW — public, locale-agnostic
            └── [qrToken]/
                ├── page.tsx                              # server — fetch via RPC, render menu
                ├── _menu-shell.tsx                       # client — locale switcher, cart context provider
                ├── _menu-header.tsx                      # client — restaurant name, table number, locale switcher
                ├── _category-tabs.tsx                    # client — sticky horizontal scrolling tabs
                ├── _item-card.tsx                        # client — opens detail sheet
                ├── _item-sheet.tsx                       # client — description + add to cart
                ├── _cart-bar.tsx                         # client — sticky bottom bar
                ├── _cart-sheet.tsx                       # client — review, edit, place order
                ├── _service-fab.tsx                      # client — floating button → call waiter etc.
                ├── _service-sheet.tsx                    # client — three options + note + submit
                ├── cart-context.tsx                      # client — Context + reducer + localStorage hook
                ├── actions.ts                            # 'use server' — wrappers around the RPCs
                └── order/
                    └── [orderId]/
                        └── page.tsx                      # server — order confirmation
```

---

## Task 1: Schema migration — order/service-request RPCs + sequence helper

**Files:**
- `supabase/migrations/0006_phase3_public_ordering.sql` (new)

The migration adds three SECURITY DEFINER functions plus a helper. All have `SET search_path = ''`. Anon gets EXECUTE on `create_order` and `create_service_request` (these are gated internally by qr_token resolution); the helper is internal.

- [ ] **Step 1: Create the migration file**

```sql
-- ============================================================
-- ScanEat — Phase 3: Public Ordering + Service Requests
-- ============================================================

-- ─── Helper: next order number per restaurant ────────────

CREATE OR REPLACE FUNCTION public.next_order_number(p_restaurant_id UUID)
RETURNS INTEGER LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT COALESCE(MAX(order_number), 0) + 1
  FROM public.orders
  WHERE restaurant_id = p_restaurant_id;
$$;
REVOKE EXECUTE ON FUNCTION public.next_order_number(UUID) FROM PUBLIC, anon, authenticated;

-- ─── Public: create_order ───────────────────────────────
-- p_items shape: jsonb array of {menu_item_id uuid, quantity int, note text?}

CREATE OR REPLACE FUNCTION public.create_order(
  p_qr_token UUID,
  p_items    JSONB,
  p_note     TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_table        public.tables%ROWTYPE;
  v_restaurant   public.restaurants%ROWTYPE;
  v_order_id     UUID;
  v_order_number INTEGER;
  v_total        NUMERIC(10,2) := 0;
  v_item         JSONB;
  v_menu_item    public.menu_items%ROWTYPE;
  v_quantity     INTEGER;
  v_item_total   NUMERIC(10,2);
BEGIN
  -- Resolve table from qr_token
  SELECT * INTO v_table FROM public.tables
    WHERE qr_token = p_qr_token AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid QR token' USING ERRCODE = '42704';
  END IF;

  SELECT * INTO v_restaurant FROM public.restaurants
    WHERE id = v_table.restaurant_id AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant inactive' USING ERRCODE = '42704';
  END IF;

  -- Validate items array
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Items required' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(p_items) > 50 THEN
    RAISE EXCEPTION 'Too many items in one order' USING ERRCODE = '22023';
  END IF;

  -- Allocate the order
  v_order_number := public.next_order_number(v_table.restaurant_id);
  INSERT INTO public.orders (restaurant_id, table_id, order_number, status, total_amount, customer_note)
  VALUES (v_table.restaurant_id, v_table.id, v_order_number, 'pending', 0, NULLIF(p_note, ''))
  RETURNING id INTO v_order_id;

  -- Insert items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT * INTO v_menu_item FROM public.menu_items
      WHERE id = (v_item->>'menu_item_id')::uuid
        AND restaurant_id = v_table.restaurant_id
        AND is_available = TRUE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Item % not available', v_item->>'menu_item_id' USING ERRCODE = '22023';
    END IF;

    v_quantity := COALESCE((v_item->>'quantity')::int, 1);
    IF v_quantity < 1 OR v_quantity > 99 THEN
      RAISE EXCEPTION 'Invalid quantity' USING ERRCODE = '22023';
    END IF;

    v_item_total := v_menu_item.price * v_quantity;
    v_total := v_total + v_item_total;

    INSERT INTO public.order_items (order_id, menu_item_id, name, price, quantity, note)
    VALUES (
      v_order_id, v_menu_item.id, v_menu_item.name, v_menu_item.price,
      v_quantity, NULLIF(v_item->>'note', '')
    );
  END LOOP;

  -- Update total + table status
  UPDATE public.orders SET total_amount = v_total WHERE id = v_order_id;
  UPDATE public.tables SET current_status = 'ordered' WHERE id = v_table.id;

  RETURN jsonb_build_object(
    'order_id',      v_order_id,
    'order_number',  v_order_number,
    'total_amount',  v_total,
    'currency',      v_restaurant.currency
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order(UUID, JSONB, TEXT) TO anon;
REVOKE EXECUTE ON FUNCTION public.create_order(UUID, JSONB, TEXT) FROM PUBLIC, authenticated;

-- ─── Public: create_service_request ─────────────────────

CREATE OR REPLACE FUNCTION public.create_service_request(
  p_qr_token UUID,
  p_type     TEXT,
  p_note     TEXT DEFAULT NULL
)
RETURNS JSONB LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_table public.tables%ROWTYPE;
  v_id    UUID;
BEGIN
  IF p_type NOT IN ('call_waiter', 'request_bill', 'request_water') THEN
    RAISE EXCEPTION 'Invalid type' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_table FROM public.tables
    WHERE qr_token = p_qr_token AND is_active = TRUE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid QR token' USING ERRCODE = '42704';
  END IF;

  INSERT INTO public.service_requests (restaurant_id, table_id, type, status, note)
  VALUES (v_table.restaurant_id, v_table.id, p_type, 'open', NULLIF(p_note, ''))
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('id', v_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_service_request(UUID, TEXT, TEXT) TO anon;
REVOKE EXECUTE ON FUNCTION public.create_service_request(UUID, TEXT, TEXT) FROM PUBLIC, authenticated;

-- ─── Public: get_order_status (anon polls until Phase 4 brings realtime) ────

CREATE OR REPLACE FUNCTION public.get_order_status(p_order_id UUID, p_qr_token UUID)
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_table public.tables%ROWTYPE;
BEGIN
  SELECT * INTO v_table FROM public.tables
    WHERE qr_token = p_qr_token AND is_active = TRUE;
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT * INTO v_order FROM public.orders
    WHERE id = p_order_id AND table_id = v_table.id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  RETURN jsonb_build_object(
    'order_number',    v_order.order_number,
    'status',          v_order.status,
    'total_amount',    v_order.total_amount,
    'created_at',      v_order.created_at,
    'acknowledged_at', v_order.acknowledged_at,
    'ready_at',        v_order.ready_at,
    'served_at',       v_order.served_at
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_order_status(UUID, UUID) TO anon;
REVOKE EXECUTE ON FUNCTION public.get_order_status(UUID, UUID) FROM PUBLIC, authenticated;
```

- [ ] **Step 2: Apply via MCP** (`apply_migration` with name `phase3_public_ordering`) or paste into the SQL editor.

- [ ] **Step 3: Run security advisors** — expect WARN-level entries for the three new SECURITY DEFINER functions (this is by design — they're the controlled anon entry points). No new criticals.

- [ ] **Step 4: Regenerate TS types** and update `src/types/database.ts` with the new functions.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/0006_phase3_public_ordering.sql src/types/database.ts
git commit -m "feat: add create_order, create_service_request, get_order_status RPCs (anon-callable, qr-token gated)"
```

---

## Task 2: Middleware exclusion for /menu

**Files:**
- `src/middleware.ts` (modified)

The current matcher excludes `api`, `trpc`, `_next`, `_vercel`, and files with extensions. It does NOT exclude `/menu/...`, so next-intl will rewrite `/menu/abc-123` to `/fr/menu/abc-123`. We need to keep `/menu/...` locale-agnostic so the QR URLs are stable.

- [ ] **Step 1: Update the matcher**

```typescript
export const config = {
  matcher: '/((?!api|trpc|menu|_next|_vercel|.*\\..*).*)',
}
```

- [ ] **Step 2: Verify** by running the dev server and visiting `/menu/some-uuid` — should NOT redirect to `/fr/menu/...`. (You'll get a 404 until Task 5 builds the route, but the URL must stay locale-free.)

- [ ] **Step 3: Commit**

```bash
git add src/middleware.ts
git commit -m "fix: exclude /menu from next-intl matcher so QR token URLs stay locale-agnostic"
```

---

## Task 3: Lib helpers — locale picker + QR generator + LocalizedText component

**Files:**
- `src/lib/menu-locale.ts` (new)
- `src/lib/qr.ts` (new)
- `src/components/shared/localized-text.tsx` (new)

- [ ] **Step 1: `src/lib/menu-locale.ts`**

```typescript
export type LocaleCode = 'ar-MA' | 'fr' | 'en'

export function pickLocalized(
  obj: Record<string, string> | null | undefined,
  preferred: LocaleCode,
  fallback: LocaleCode = 'fr',
): string {
  if (!obj) return ''
  return (
    obj[preferred] ||
    obj[fallback] ||
    Object.values(obj).find((v) => v && v.trim()) ||
    ''
  )
}
```

- [ ] **Step 2: `src/lib/qr.ts`**

```typescript
import QRCode from 'qrcode'

export async function qrSvg(text: string, size = 320): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    margin: 1,
    width: size,
    color: { dark: '#171717', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  })
}

export function menuUrlForToken(qrToken: string): string {
  const base = process.env.NEXT_PUBLIC_QR_BASE_URL ?? 'https://scaneat.ma/menu'
  return `${base}/${qrToken}`
}
```

- [ ] **Step 3: `src/components/shared/localized-text.tsx`**

```typescript
import { pickLocalized, type LocaleCode } from '@/lib/menu-locale'

interface Props {
  value: Record<string, string> | null | undefined
  locale: LocaleCode
  fallback?: LocaleCode
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div'
  className?: string
}

export function LocalizedText({ value, locale, fallback = 'fr', as: Tag = 'span', className }: Props) {
  const text = pickLocalized(value, locale, fallback)
  if (!text) return null
  return <Tag className={className}>{text}</Tag>
}
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/menu-locale.ts src/lib/qr.ts src/components/shared/localized-text.tsx
git commit -m "feat: add menu-locale picker, QR SVG helper, LocalizedText component"
```

---

## Task 4: Owner tables management

**Files:**
- `src/app/[locale]/dashboard/tables/page.tsx` (new — server)
- `src/app/[locale]/dashboard/tables/_table-list.tsx` (new — client)
- `src/app/[locale]/dashboard/tables/_table-dialog.tsx` (new — client)
- `src/app/[locale]/dashboard/tables/_qr-preview.tsx` (new — client)
- `src/app/[locale]/dashboard/tables/actions.ts` (new — server actions)
- `src/app/[locale]/dashboard/tables/print/page.tsx` (new — printable QR sheet)
- `src/lib/validations/table.ts` (new)
- `src/app/[locale]/dashboard/_components/sidebar.tsx` (modified — add Tables nav item)

The owner can: create a table (auto-incrementing `table_number`), edit its label, delete, view its QR, and print all QR codes on a single page.

- [ ] **Step 1: `src/lib/validations/table.ts`**

```typescript
import { z } from 'zod'

export const tableSchema = z.object({
  table_number: z.coerce.number().int().min(1).max(9999),
  label:        z.string().max(40).nullable().or(z.literal('')),
  is_active:    z.boolean(),
})

export type TableValues = z.infer<typeof tableSchema>
```

- [ ] **Step 2: `tables/actions.ts`**

Same `authorizeOwner(restaurantId)` helper pattern as menu actions. Implement `createTable(restaurantId, values)`, `updateTable(id, values)`, `deleteTable(id)`. Note: do NOT allow editing `qr_token` (it's the customer-facing identity).

For `createTable`, auto-derive the next `table_number` if the user didn't pick one (max(table_number)+1, default 1). Reject duplicates (DB has UNIQUE on (restaurant_id, table_number)).

- [ ] **Step 3: `tables/page.tsx`** (server)

Fetches `tables` for the owner's restaurant. Renders `<TableList>`.

- [ ] **Step 4: `tables/_table-list.tsx`** (client)

Grid of cards: each shows `Table N`, label, status badge, QR preview button, edit button, delete button.

- [ ] **Step 5: `tables/_qr-preview.tsx`** (client)

Modal showing the QR code (rendered server-side via the `qrSvg` helper passed as a prop) plus the URL and a "Print all" link to `/dashboard/tables/print`.

- [ ] **Step 6: `tables/_table-dialog.tsx`** (client)

Create/edit form. Fields: table number (number input), label (text), is_active (switch).

- [ ] **Step 7: `tables/print/page.tsx`** (server)

Lays out all tables' QR codes in a printable grid (4 per A4 page). Includes the restaurant name + table number + label under each QR. Uses `@media print { .no-print { display: none; } }` styles for an in-page "Print" button.

- [ ] **Step 8: Update sidebar**

Add the Tables nav link in `_components/sidebar.tsx` between Menu and Staff:

```tsx
<NavLink href={`${base}/tables`} icon={QrCode} label="Tables" />
```

(Import `QrCode` from `lucide-react`.)

- [ ] **Step 9: Loading skeleton**

Add `tables/loading.tsx` matching the table grid shape.

- [ ] **Step 10: Commit**

```bash
git add src/lib/validations/table.ts "src/app/[locale]/dashboard/tables/" "src/app/[locale]/dashboard/_components/sidebar.tsx"
git commit -m "feat: tables management — list, create/edit, QR preview, printable QR sheet"
```

---

## Task 5: Public menu route — server fetch + shell

**Files:**
- `src/app/menu/[qrToken]/page.tsx` (new — server)
- `src/app/menu/[qrToken]/_menu-shell.tsx` (new — client)
- `src/app/menu/[qrToken]/cart-context.tsx` (new — client)
- `src/app/menu/[qrToken]/not-found.tsx` (new)

The page calls `get_menu_by_qr_token(uuid)` server-side using the anon Supabase client, narrows the JSON shape, and renders the menu shell. The shell is a client component that owns the locale UI state and wraps everything in the `CartProvider`.

- [ ] **Step 1: `page.tsx`**

```typescript
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MenuShell } from './_menu-shell'

interface MenuData {
  restaurant: {
    id: string; name: string; logo_url: string | null
    default_locale: 'ar-MA' | 'fr' | 'en'
    currency: string
    theme_accent: string | null
  }
  table: { id: string; table_number: number; label: string | null; current_status: string }
  categories: Array<{
    id: string; name: Record<string, string>; display_order: number
    items: Array<{
      id: string; name: Record<string, string>; description: Record<string, string>
      price: number; image_url: string | null
      is_available: boolean; display_order: number
    }>
  }>
}

export default async function PublicMenuPage({
  params,
}: {
  params: Promise<{ qrToken: string }>
}) {
  const { qrToken } = await params
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_menu_by_qr_token', { p_qr_token: qrToken })

  if (error || !data) notFound()

  return <MenuShell qrToken={qrToken} data={data as unknown as MenuData} />
}

export const dynamic = 'force-dynamic'  // never cache; menu data + status can change
```

- [ ] **Step 2: `cart-context.tsx`**

```typescript
'use client'

import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'

export interface CartLine {
  menu_item_id: string
  name: Record<string, string>
  price: number
  quantity: number
  note?: string
  image_url: string | null
}

interface State { lines: CartLine[]; note: string }
type Action =
  | { type: 'ADD'; line: Omit<CartLine, 'quantity'>; quantity?: number }
  | { type: 'INC'; menu_item_id: string }
  | { type: 'DEC'; menu_item_id: string }
  | { type: 'REMOVE'; menu_item_id: string }
  | { type: 'SET_NOTE'; note: string }
  | { type: 'CLEAR' }
  | { type: 'HYDRATE'; state: State }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'ADD': {
      const existing = state.lines.find((l) => l.menu_item_id === action.line.menu_item_id)
      const qty = action.quantity ?? 1
      if (existing) {
        return {
          ...state,
          lines: state.lines.map((l) =>
            l.menu_item_id === action.line.menu_item_id
              ? { ...l, quantity: l.quantity + qty }
              : l,
          ),
        }
      }
      return { ...state, lines: [...state.lines, { ...action.line, quantity: qty }] }
    }
    case 'INC':
      return {
        ...state,
        lines: state.lines.map((l) =>
          l.menu_item_id === action.menu_item_id ? { ...l, quantity: l.quantity + 1 } : l,
        ),
      }
    case 'DEC':
      return {
        ...state,
        lines: state.lines
          .map((l) =>
            l.menu_item_id === action.menu_item_id ? { ...l, quantity: l.quantity - 1 } : l,
          )
          .filter((l) => l.quantity > 0),
      }
    case 'REMOVE':
      return { ...state, lines: state.lines.filter((l) => l.menu_item_id !== action.menu_item_id) }
    case 'SET_NOTE':
      return { ...state, note: action.note }
    case 'CLEAR':
      return { lines: [], note: '' }
    case 'HYDRATE':
      return action.state
  }
}

const CartContext = createContext<{
  state: State
  dispatch: React.Dispatch<Action>
  itemCount: number
  total: number
} | null>(null)

const KEY_PREFIX = 'scaneat:cart:'

export function CartProvider({ qrToken, children }: { qrToken: string; children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { lines: [], note: '' })

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY_PREFIX + qrToken)
      if (raw) dispatch({ type: 'HYDRATE', state: JSON.parse(raw) })
    } catch { /* ignore */ }
  }, [qrToken])

  useEffect(() => {
    try {
      localStorage.setItem(KEY_PREFIX + qrToken, JSON.stringify(state))
    } catch { /* ignore */ }
  }, [qrToken, state])

  const itemCount = state.lines.reduce((sum, l) => sum + l.quantity, 0)
  const total = state.lines.reduce((sum, l) => sum + l.price * l.quantity, 0)

  return (
    <CartContext.Provider value={{ state, dispatch, itemCount, total }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
```

- [ ] **Step 3: `_menu-shell.tsx`**

The shell wraps everything in `<CartProvider>`, owns the customer locale (`useState<LocaleCode>(data.restaurant.default_locale)`), and lays out: `<MenuHeader>` (sticky), `<CategoryTabs>` (sticky below header), `<main>` with category sections and item cards, `<CartBar>` (sticky bottom), `<ServiceFab>` (floating).

- [ ] **Step 4: `not-found.tsx`** — friendly "QR code not recognized" page with a link to scaneat.ma

- [ ] **Step 5: Commit**

```bash
git add "src/app/menu/"
git commit -m "feat: public menu route — fetch via RPC, shell with cart context, locale state"
```

---

## Task 6: Public menu UI — header, tabs, item cards, item sheet

**Files:**
- `src/app/menu/[qrToken]/_menu-header.tsx` (new — client)
- `src/app/menu/[qrToken]/_category-tabs.tsx` (new — client)
- `src/app/menu/[qrToken]/_item-card.tsx` (new — client)
- `src/app/menu/[qrToken]/_item-sheet.tsx` (new — client)

Mobile-first: the menu is intended for phones at restaurants. Single column. Big tap targets. Sticky header, sticky category tabs, large readable type.

- [ ] **Step 1: `_menu-header.tsx`**

Logo or restaurant name (left), table number badge (right), locale switcher (right). Sticky top, opaque surface bg, subtle shadow when scrolled.

- [ ] **Step 2: `_category-tabs.tsx`**

Horizontal scrolling list of category names. Click → smooth scrolls to the category section. Active tab is the one currently visible (use `IntersectionObserver` on category sections). Sticky below the header.

- [ ] **Step 3: `_item-card.tsx`**

Renders one item: thumbnail (left or absent), localized name + description (truncated), price right-aligned. Click → opens `<ItemSheet>`. Unavailable items render at 50% opacity and are unclickable.

- [ ] **Step 4: `_item-sheet.tsx`**

Bottom Sheet (shadcn). Shows full image, full description, price, quantity stepper (-/+, default 1), optional note input, "Add to cart" CTA. Dispatches `{ type: 'ADD', line, quantity }` to the cart.

- [ ] **Step 5: Commit**

```bash
git add "src/app/menu/[qrToken]/_menu-header.tsx" "src/app/menu/[qrToken]/_category-tabs.tsx" "src/app/menu/[qrToken]/_item-card.tsx" "src/app/menu/[qrToken]/_item-sheet.tsx"
git commit -m "feat: public menu UI — sticky header, category tabs, item cards, detail sheet"
```

---

## Task 7: Cart bar + cart sheet + place-order action

**Files:**
- `src/app/menu/[qrToken]/_cart-bar.tsx` (new — client)
- `src/app/menu/[qrToken]/_cart-sheet.tsx` (new — client)
- `src/app/menu/[qrToken]/actions.ts` (new — server action)
- `src/lib/validations/order.ts` (new)

- [ ] **Step 1: `validations/order.ts`**

```typescript
import { z } from 'zod'

export const orderItemSchema = z.object({
  menu_item_id: z.string().uuid(),
  quantity:     z.number().int().min(1).max(99),
  note:         z.string().max(200).optional(),
})

export const placeOrderSchema = z.object({
  qr_token: z.string().uuid(),
  items:    z.array(orderItemSchema).min(1).max(50),
  note:     z.string().max(500).optional(),
})

export type PlaceOrderValues = z.infer<typeof placeOrderSchema>
```

- [ ] **Step 2: `actions.ts`**

```typescript
'use server'

import { createClient } from '@/lib/supabase/server'
import { placeOrderSchema, type PlaceOrderValues } from '@/lib/validations/order'

export async function placeOrder(values: PlaceOrderValues) {
  const parsed = placeOrderSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_order', {
    p_qr_token: parsed.data.qr_token,
    p_items:    parsed.data.items,
    p_note:     parsed.data.note ?? null,
  })

  if (error) return { error: error.message }
  return { success: true, data: data as { order_id: string; order_number: number; total_amount: number; currency: string } }
}
```

- [ ] **Step 3: `_cart-bar.tsx`**

Sticky bottom bar. Shows item count + total. Hidden when cart is empty. Click → opens `<CartSheet>`.

```typescript
'use client'

import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { useCart } from './cart-context'
import { CartSheet } from './_cart-sheet'
import { formatPrice } from '@/lib/utils'

interface Props { qrToken: string; currency: string }

export function CartBar({ qrToken, currency }: Props) {
  const { itemCount, total } = useCart()
  const [open, setOpen] = useState(false)
  if (itemCount === 0) return null
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 bg-accent px-5 py-4 text-accent-fg shadow-lg transition-colors hover:bg-accent-hover"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <ShoppingBag className="h-4 w-4" /> {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </span>
        <span className="text-sm font-semibold nums">{formatPrice(total, currency)} · View cart</span>
      </button>
      <CartSheet open={open} onOpenChange={setOpen} qrToken={qrToken} currency={currency} />
    </>
  )
}
```

- [ ] **Step 4: `_cart-sheet.tsx`**

Bottom Sheet. Lists each line with quantity stepper, individual line total, remove button. Below: customer note textarea. Below: total. Bottom: "Place order" CTA. On submit, calls `placeOrder` server action; on success, dispatches `CLEAR` and `router.push(\`/menu/${qrToken}/order/${data.order_id}\`)`.

- [ ] **Step 5: Commit**

```bash
git add src/lib/validations/order.ts "src/app/menu/[qrToken]/_cart-bar.tsx" "src/app/menu/[qrToken]/_cart-sheet.tsx" "src/app/menu/[qrToken]/actions.ts"
git commit -m "feat: customer cart bar + cart sheet + placeOrder server action"
```

---

## Task 8: Service request FAB

**Files:**
- `src/app/menu/[qrToken]/_service-fab.tsx` (new — client)
- `src/app/menu/[qrToken]/_service-sheet.tsx` (new — client)
- `src/lib/validations/service-request.ts` (new)
- Reuse `actions.ts` from Task 7 — add `requestService`

- [ ] **Step 1: `validations/service-request.ts`**

```typescript
import { z } from 'zod'

export const serviceRequestSchema = z.object({
  qr_token: z.string().uuid(),
  type:     z.enum(['call_waiter', 'request_bill', 'request_water']),
  note:     z.string().max(200).optional(),
})

export type ServiceRequestValues = z.infer<typeof serviceRequestSchema>
```

- [ ] **Step 2: Add to `actions.ts`**

```typescript
'use server'
// ... existing imports ...
import { serviceRequestSchema, type ServiceRequestValues } from '@/lib/validations/service-request'

export async function requestService(values: ServiceRequestValues) {
  const parsed = serviceRequestSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createClient()
  const { error } = await supabase.rpc('create_service_request', {
    p_qr_token: parsed.data.qr_token,
    p_type:     parsed.data.type,
    p_note:     parsed.data.note ?? null,
  })
  if (error) return { error: error.message }
  return { success: true }
}
```

- [ ] **Step 3: `_service-fab.tsx`**

Floating button at the inline-end + bottom edge (above the cart bar if present). Icon: `Bell`. Click opens `<ServiceSheet>`.

- [ ] **Step 4: `_service-sheet.tsx`**

Three big buttons: "Call waiter", "Request bill", "Ask for water" (each with an icon). Optional note textarea. On submit → calls `requestService`, shows toast confirmation, closes sheet.

- [ ] **Step 5: Commit**

```bash
git add src/lib/validations/service-request.ts "src/app/menu/[qrToken]/_service-fab.tsx" "src/app/menu/[qrToken]/_service-sheet.tsx" "src/app/menu/[qrToken]/actions.ts"
git commit -m "feat: customer service request FAB — call waiter, request bill, request water"
```

---

## Task 9: Order confirmation page

**Files:**
- `src/app/menu/[qrToken]/order/[orderId]/page.tsx` (new — server)
- `src/app/menu/[qrToken]/order/[orderId]/_status-poller.tsx` (new — client)

After placing an order, customer is redirected here. Page calls `get_order_status(orderId, qrToken)` server-side. Shows order number, total, status badge with localized labels. The client component polls every 5 seconds for status updates (until Phase 4 brings realtime).

- [ ] **Step 1: `page.tsx`**

```typescript
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { StatusPoller } from './_status-poller'

export default async function OrderPage({
  params,
}: {
  params: Promise<{ qrToken: string; orderId: string }>
}) {
  const { qrToken, orderId } = await params
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('get_order_status', {
    p_order_id: orderId,
    p_qr_token: qrToken,
  })
  if (error || !data) notFound()
  return <StatusPoller initial={data as never} qrToken={qrToken} orderId={orderId} />
}

export const dynamic = 'force-dynamic'
```

- [ ] **Step 2: `_status-poller.tsx`**

Client component. Renders order number, status with a localized label, total. Uses `setInterval` (5s) to re-fetch via `supabase.rpc('get_order_status', ...)` on the browser client. Stops polling when status is `served` or `cancelled`.

- [ ] **Step 3: Commit**

```bash
git add "src/app/menu/[qrToken]/order/"
git commit -m "feat: order confirmation page with 5s status polling"
```

---

## Task 10: Internationalization for the public menu

**Files:**
- `messages/{ar-MA,fr,en}.json` (modified — add `publicMenu` section)

The public menu has its own UI strings (separate from the dashboard locale namespace): cart labels, "Add to cart", quantity, place order, service buttons, order status labels, etc. Translate all three locales.

Suggested keys:

```jsonc
{
  "publicMenu": {
    "table": "Table",
    "addToCart": "Add to cart",
    "viewCart": "View cart",
    "items": "items",
    "item": "item",
    "yourOrder": "Your order",
    "specialRequest": "Special request (optional)",
    "specialRequestPlaceholder": "Any allergies, modifications, dietary requirements?",
    "placeOrder": "Place order",
    "placing": "Placing…",
    "emptyCart": "Your cart is empty",
    "callWaiter": "Call waiter",
    "requestBill": "Request bill",
    "requestWater": "Ask for water",
    "service": "Service",
    "noteOptional": "Note (optional)",
    "send": "Send",
    "sent": "Request sent",
    "orderConfirmed": "Order placed",
    "orderNumber": "Order #",
    "orderStatus": {
      "pending":      "Sent to kitchen",
      "acknowledged": "Confirmed",
      "preparing":    "Preparing",
      "ready":        "Ready",
      "served":       "Served",
      "cancelled":    "Cancelled"
    },
    "qrInvalid": "QR code not recognized",
    "qrInvalidBody": "This QR may be from a closed restaurant or an old printout. Ask staff for a fresh code."
  }
}
```

Translate to `fr` and `ar-MA`.

For client components on the public menu, you have two options:
1. Pass strings down as props from a server component that imports the right messages file
2. Use a lightweight client-side translator helper (since next-intl on `/menu/...` would require a new provider — easier to skip)

Recommendation: option (1). Pass a `t: Record<string, string>` prop down the tree. Keeps the public route cleanly outside next-intl.

- [ ] **Step 1: Add the translation keys to all three message files**
- [ ] **Step 2: In `page.tsx` (Task 5)**, dynamically import the right `messages/{locale}.json` based on `data.restaurant.default_locale`, pass `messages.publicMenu` as a `t` prop into `<MenuShell>`. The shell threads it through children.
- [ ] **Step 3: When the customer flips the locale switcher**, fetch the new locale's strings (use a `'use client'` switcher that swaps `t` via context).

If the threading gets ugly, refactor to a small `MenuI18nProvider` that exposes `useT()` — keep it scoped to the menu route only.

- [ ] **Step 4: Commit**

```bash
git add messages/ "src/app/menu/"
git commit -m "feat: i18n for public menu — translations + customer locale switcher wiring"
```

---

## Task 11: Polish — empty states, loading skeletons, accessibility, mobile testing

**Files:** various

- [ ] **Loading skeletons**
  - `src/app/menu/[qrToken]/loading.tsx` — header + tabs + 3 item card skeletons
  - `src/app/menu/[qrToken]/order/[orderId]/loading.tsx` — centered card skeleton

- [ ] **Empty states**
  - Restaurant has no menu yet: friendly "Menu coming soon" empty state with restaurant name
  - Category has no available items: hide the category entirely
  - Cart is empty: in the cart sheet, show empty illustration + "Browse menu" CTA

- [ ] **Accessibility checks**
  - All buttons have `aria-label`s where icon-only
  - Quantity steppers use `aria-live="polite"` on the count
  - Locale switcher uses `dir` attribute correctly
  - Color contrast: verify `text-accent-fg on bg-accent` passes WCAG AA

- [ ] **Mobile QA checklist** — open the Chrome DevTools device emulator and verify:
  - iPhone SE (375px) — sticky header doesn't overlap content
  - Pixel 7 — cart bar doesn't overlap the FAB
  - Landscape iPhone — sheets don't get clipped
  - Slow 3G throttling — initial load under 3s, image lazy-loading works

- [ ] **Verify `/menu/[token]` does not require auth** — clear cookies, visit a fresh QR URL, confirm the menu renders without sign-in.

- [ ] **Final build + lint**

```bash
npm run lint && npm run build
```

- [ ] **Re-run security advisors** to confirm no new criticals.

- [ ] **Commit**

```bash
git add .
git commit -m "feat: Phase 3 polish — loading states, empty states, a11y, mobile QA; Phase 3 complete"
```

---

## Verification

### Premium Feel Test — Phase 3

The customer-facing menu is the highest-stakes UI in the app. Focus areas:

- [ ] Menu loads in under 1.5 s on dev (warm cache)
- [ ] Initial render has zero layout shift (image dimensions reserved)
- [ ] Sticky header has subtle shadow only when scrolled past hero
- [ ] Category tabs scroll horizontally smoothly; active tab indicator is animated, not abrupt
- [ ] Item card tap shows immediate press feedback (`active:scale-[0.98]` or similar)
- [ ] Item sheet slides up with `motion`/`framer-motion`-style ease (already in Tailwind: `out-quart`)
- [ ] Cart bar appearance is animated (slide up from below) when first item added
- [ ] Place-order CTA shows clear loading state; doesn't allow double-tap
- [ ] Order confirmation page has a clear "what's next" — order number large, status visible
- [ ] Service request modal feels intentional, not janky — the three buttons are equally weighted
- [ ] Arabic / RTL: cart bar, FAB, quantity stepper, sheet headers all flip correctly
- [ ] Dark mode: terracotta accent stays vibrant; surfaces have enough contrast

### Security Checklist — Phase 3

- [ ] Anon can call `create_order` only via the RPC (not direct table inserts)
- [ ] `create_order` validates qr_token → table → restaurant chain; rejects invalid tokens
- [ ] `create_order` validates each item's `menu_item_id` belongs to the resolved restaurant + is `is_available = TRUE`
- [ ] Quantity bounds enforced (1-99) and item count cap (50)
- [ ] `create_service_request` validates `type` enum
- [ ] All three new SECURITY DEFINER functions have `SET search_path = ''`
- [ ] No new RLS policies allow anon to read `orders` or `service_requests` directly (kitchen sees them through member RLS)
- [ ] `NEXT_PUBLIC_QR_BASE_URL` falls back to a sane default; never `undefined` in URLs

### Functional Smoke Test

- [ ] Owner creates a table → QR appears with the production URL
- [ ] Print page lays out 4 QRs per A4
- [ ] Scan QR (or paste URL) → menu loads with restaurant name + table number
- [ ] Add item → cart bar appears with item count + total
- [ ] Open cart sheet → quantities can be edited; lines can be removed
- [ ] Place order → redirected to confirmation page with order number
- [ ] Owner sees the order in `orders` table (will surface in kitchen dashboard in Phase 4)
- [ ] Service request → row appears in `service_requests`
- [ ] Customer can switch locale mid-session; existing cart contents persist
- [ ] Refresh the menu page → cart contents survive (localStorage)
- [ ] Visit a bogus QR token → friendly not-found page

---

## What comes next (Phase 4)

Phase 4 is the **kitchen + waiter dashboards**: real-time order queue, status updates (acknowledge → preparing → ready → served), service request inbox, plus the offline-first architecture (`idb` + service worker) so a flaky restaurant Wi-Fi connection never costs an order.

Start Phase 4 only after a customer can scan, browse, order, and get a confirmation page in all three locales, and the restaurant's `orders` and `service_requests` tables fill up correctly under hand testing.
