# Phase 5 — Staff Auth Completion

## Goal
Staff (kitchen, waiter) land on their correct work page immediately after accepting an invite or signing in. No one ever ends up staring at an owner dashboard they can't access.

**Architecture sentence:** Add a `resolveAuthRoute(locale)` server-side helper that reads `restaurant_members` + `platform_admins` and returns the canonical home path for any authenticated user; wire it into the sign-in page, the auth callback, and the invite email's `redirectTo`.

---

## Out of scope (deferred)
- Setting a password UI after invite accept — users can use Forgot Password
- Invited-user edge case where the Supabase user already exists before the invite (trigger won't fire for existing rows in `auth.users`; deferred to a follow-up RPC)
- PWA push, analytics dashboard, full-screen KDS — Phase 5B

---

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Role detection | Server action / server helper (`resolveAuthRoute`) | Needs RLS-guarded DB reads; can't run on client |
| Callback fallback locale | `routing.defaultLocale` (`fr`) | Callback lives at `/api/auth/callback` (outside `[locale]`); user can switch after |
| Invite `redirectTo` | Role-specific path baked into the magic-link | Removes the need for the callback to probe the DB for invitees |
| "Set password" nudge | Deferred | Supabase session created by invite link is valid; Forgot Password covers the gap |

---

## Role routing table

| Condition | Destination |
|---|---|
| `platform_admins` row exists | `/{locale}/admin` |
| `restaurant_members.role = 'owner'` | `/{locale}/dashboard` |
| `restaurant_members.role = 'kitchen'` | `/{locale}/kitchen` |
| `restaurant_members.role = 'waiter'` | `/{locale}/waiter` |
| No membership yet | `/{locale}/onboarding` |
| Not authenticated | `/{locale}/sign-in` |

---

## File changes

```
src/
  lib/
    auth-redirect.ts              NEW — resolveAuthRoute(locale) helper
  app/
    [locale]/
      (auth)/
        sign-in/
          page.tsx                MOD — call resolveAuthRoute after signInWithPassword
    api/
      auth/
        callback/
          route.ts               MOD — use resolveAuthRoute as fallback when next is absent
    [locale]/
      dashboard/
        staff/
          actions.ts             MOD — pass redirectTo in inviteUserByEmail
```

---

## Tasks

- [ ] **T1** — `src/lib/auth-redirect.ts` — new `resolveAuthRoute(locale)` server helper
  - Reads `platform_admins`, then `restaurant_members` (single row, ordered by `created_at asc`)
  - Returns the full path string (e.g. `/fr/kitchen`)
  - No redirect side-effects — just returns a string so callers control the actual redirect

- [ ] **T2** — `src/app/[locale]/(auth)/sign-in/page.tsx` — role-aware redirect after sign-in
  - Import and call `resolveAuthRoute(locale)` after `signInWithPassword` succeeds
  - Replace hardcoded `router.push(\`/\${locale}/dashboard\`)` 

- [ ] **T3** — `src/app/api/auth/callback/route.ts` — smart fallback
  - When `next` is absent (no `?next=` in URL), call `resolveAuthRoute(routing.defaultLocale)` after `exchangeCodeForSession`
  - When `next` is present (invite emails will always provide it), use it as-is (existing behaviour)

- [ ] **T4** — `src/app/[locale]/dashboard/staff/actions.ts` — `redirectTo` in invite email
  - Pass `redirectTo: \`\${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback?next=/\${routing.defaultLocale}/\${role}\`` to `inviteUserByEmail`
  - `role` is `parsed.data.role` which is already `'kitchen'` | `'waiter'` and matches the route segments exactly

- [ ] **T5** — Build verification (`npm run build`)

---

## Verification

### Functional smoke test
1. Sign in as owner → lands on `/fr/dashboard` ✅
2. Sign in as kitchen staff → lands on `/fr/kitchen` ✅
3. Sign in as waiter → lands on `/fr/waiter` ✅
4. Sign in as brand-new user (no membership) → lands on `/fr/onboarding` ✅
5. Owner sends invite → invitee clicks email → lands on `/fr/kitchen` (or `/fr/waiter`) ✅
6. Accessing `/fr/kitchen` as waiter still redirects to `/fr/waiter` (layout guard unchanged) ✅

### Security checklist
- `resolveAuthRoute` always calls `supabase.auth.getUser()` (server-validated, never `getSession()`)
- Auth callback still validates `next` against open-redirect (starts with `/`, no `://`)
- No new RLS policies required — existing `restaurant_members` SELECT policy covers this

---

## What comes next (Phase 5B)
- Analytics dashboard (revenue by day/week, top items, busiest hours)
- Full-screen KDS mode (kiosk button, `F11` shortcut)
- PWA push notifications (service worker + Web Push for background kitchen alerts)
