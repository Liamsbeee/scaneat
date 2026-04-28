# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Next.js dev server on http://localhost:3000
npm run build    # Production build (also runs TypeScript check across the project)
npm run start    # Serve the production build
npm run lint     # Next/ESLint (eslint-config-next)
```

There is no test runner configured. `npm run build` is the canonical way to verify the project compiles end-to-end — it runs `tsc` and pre-renders all locale routes, so locale-specific issues surface here.

The Supabase migration in `supabase/migrations/0001_initial_schema.sql` must be applied before the app is functional. Either run `npx supabase db push` (if the Supabase CLI is configured) or paste the SQL into the project's SQL editor at supabase.com.

## Architecture

ScanEat is a multi-tenant Next.js 14 (App Router) SaaS for QR-based restaurant ordering. Three locales are supported: `ar-MA` (RTL), `fr` (default), `en`.

### Pinned versions — do not bump

- **Tailwind CSS `3.4.19`** — pinned exactly. shadcn@2.3.0 requires Tailwind v3; v4 breaks the CLI and the design-token CSS-variable scheme.
- **shadcn `2.3.0`** — last v3-compatible release. New components must be installed with `npx shadcn@2.3.0 add <name>`, never `@latest`.
- **`motion`** package (not `framer-motion`). Import path is `motion/react`.
- **next-intl `^4.9.2`** — v3 APIs differ; only use v4 patterns (`defineRouting`, `hasLocale`, async `params`).

### Routing & i18n

- All UI lives under `src/app/[locale]/...`. The bare `src/app/layout.tsx` returns `children` only; the locale layout (`src/app/[locale]/layout.tsx`) sets `<html lang dir>`, loads fonts, and wraps in `NextIntlClientProvider` + `ThemeProvider`.
- `src/i18n/routing.ts` is the single source of truth for the locale list. `src/i18n/request.ts` resolves messages from `messages/{locale}.json`.
- `next.config.mjs` wraps the config with `createNextIntlPlugin('./src/i18n/request.ts')` — required for the App Router. Don't remove this wrapper.
- RTL is driven by `dir="rtl"` set in the locale layout when `locale === 'ar-MA'`. Prefer logical Tailwind utilities (`text-start`, `ms-*`, `me-*`, `justify-end rtl:justify-start`) over physical ones (`text-left`, `ml-*`, `justify-end` alone).

### Middleware chain (security-critical)

`src/middleware.ts` runs next-intl first to capture its `NextResponse`, then threads that **same response object** through Supabase's cookie layer to refresh the session. The pattern is:

1. `const i18nResponse = handleI18nRouting(request)`
2. Create the Supabase server client whose `setAll` mutates `request.cookies` and `i18nResponse.cookies` (the existing object — do not create a new `NextResponse.next()`).
3. `await supabase.auth.getUser()` — the call itself triggers the token refresh; nothing must run between client creation and this line.
4. Return the same `i18nResponse`.

Breaking this ordering produces silent auth-cookie loss.

### Auth & route guarding

- The middleware **only refreshes** sessions; it does not gate routes. Protected routes use **server-component layout guards** (see `src/app/[locale]/onboarding/layout.tsx` and `src/app/[locale]/admin/layout.tsx`) that call `supabase.auth.getUser()` and `redirect()` if needed.
- Always use `supabase.auth.getUser()` (server-validated) — never `getSession()` (which only reads the cookie).
- Two Supabase client factories exist: `src/lib/supabase/client.ts` (`createBrowserClient`) for client components and `src/lib/supabase/server.ts` (async `createServerClient` with `await cookies()`) for server components and Route Handlers. Always use the right one for the context.
- The OAuth/magic-link callback at `src/app/api/auth/callback/route.ts` validates the `next` query param against open-redirects (must start with `/`, must not contain `://`) and falls back to `routing.defaultLocale`.

### Supabase / database model

- 11 tables, RLS enforced on all of them. Tenant isolation goes through three `SECURITY DEFINER` helpers (all with `SET search_path = ''`): `get_my_restaurant_ids()`, `is_restaurant_owner(uuid)`, `is_platform_admin()`. RLS policies must use these helpers, not direct `auth.uid()` joins, to avoid recursive policy evaluation.
- A trigger (`on_restaurant_created`) auto-inserts the owner into `restaurant_members` with role `'owner'` after a `restaurants` INSERT — application code does not need to insert the owner row.
- Public (anon) menu access goes through the `get_menu_by_qr_token(uuid)` SECURITY DEFINER RPC — granted to `anon`. There is no direct anon SELECT on `restaurants`, `tables`, `menu_items`, etc.
- Localized text fields (`menu_categories.name`, `menu_items.name`, `menu_items.description`, `order_items.name`) are `JSONB` keyed by locale code, not separate columns.

### Design system

- **All colors are CSS custom properties.** Defined in `:root` and `.dark` blocks of `src/app/globals.css`. `tailwind.config.ts` references them as `var(--color-*)`. **Never write hex values in TSX.** Use semantic class names: `bg-bg`, `bg-surface`, `text-fg`, `text-fg-muted`, `bg-accent`, `text-accent`, `bg-accent-subtle`, plus `success`/`warning`/`danger`/`info` and their `*-subtle` variants.
- Brand accent is terracotta `#C9501C` (CSS var `--color-accent`). Shadcn's default neutral/slate palette has been removed — adding new shadcn components will overwrite `globals.css` and `tailwind.config.ts`; revert those files immediately and only keep the new component file.
- `src/components/ui/` holds customized shadcn primitives. `src/components/shared/` holds higher-level composed pieces (`PageHeader`, `StatCard`, `EmptyState`, `FormField`, `ThemeToggle`, `LocaleSwitcher`).
- `FormField` uses **implicit label wrapping** (a `<label>` containing both the label text and the input) for accessibility — don't change to `htmlFor`/`id` without preserving that contract.
- A dev-only showcase lives at `/[locale]/design-system` (returns 404 in production). Use it to verify visual changes across light/dark and locale switches.

### Forms

The standard form stack is React Hook Form + Zod (`@hookform/resolvers/zod`) + the design system's `FormField` + `Input` components. Always pass `noValidate` on the `<form>` to prevent the browser's native validation from racing with Zod. Schemas live in `src/lib/validations/`.

### Locale segment access

In server components use `getLocale()` from `next-intl/server`. In client components use `useLocale()` from `next-intl`. Avoid `useParams<{ locale: string }>()` — it works but couples to the route segment name.

### Dropdowns rendered in portals

Radix `DropdownMenuContent` is portal-rendered at `<body>`, so `className="w-full"` does not match the trigger's width. To make a dropdown match its trigger, use `style={{ width: 'var(--radix-dropdown-menu-trigger-width)' }}`.
