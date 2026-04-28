# ScanEat — Phase 2: Owner Dashboard

> **For agentic workers:** Use `superpowers:subagent-driven-development` to execute this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dashboard stub with a real owner workspace. Owners can edit restaurant settings, invite kitchen/waiter staff, and manage their menu (localized categories + items, drag-to-reorder, image uploads).

**Architecture:** Server-rendered shell + Server Actions for mutations. The dashboard layout becomes a sidebar + main content. Localized JSONB text (menu names/descriptions) is edited through a tabbed editor. Drag-to-reorder uses `@dnd-kit` with optimistic UI; persistence happens via a single Server Action that batches `display_order` updates. Menu images upload to a Supabase Storage bucket scoped per-restaurant.

**Out of scope (deferred):**
- Tables + QR codes → Phase 3 (lives with the public menu flow)
- AI image generation, stock library → Phase 5
- Multi-restaurant switcher → later phase (assume 1 restaurant per owner; we'll grab `[0]` from the user's restaurants)
- Owner profile / password change → small later phase

---

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Drag library | `@dnd-kit/core` + `@dnd-kit/sortable` | De-facto standard, keyboard-accessible, ~10KB |
| Mutation pattern | Server Actions (`'use server'`) | No API routes, automatic CSRF, idiomatic Next.js 14 |
| Image storage | Supabase Storage `menu-images` bucket | Public-read, owner-write via RLS path scoping |
| Staff invite | `restaurant_invites` table + `auth.users` insert trigger | Clean data model; auth.admin.inviteUserByEmail sends magic link |
| Type safety | Generate `database.ts` from Supabase | Eliminates `as string` casts across the app |
| Localized JSON edit | `LocaleTabs` component | Tabs per locale; default-locale required, others optional |

---

## File Structure (additions / modifications)

```
scaneat/
├── docs/
│   └── plans/
│       └── 2026-04-28-phase-2-owner-dashboard.md   # this file
│
├── supabase/
│   └── migrations/
│       └── 0004_phase2_invites_storage.sql         # invites + storage + handle_new_user
│
└── src/
    ├── types/
    │   └── database.ts                             # generated from Supabase
    │
    ├── lib/
    │   ├── supabase/
    │   │   ├── client.ts                           # MODIFIED — pass Database generic
    │   │   ├── server.ts                           # MODIFIED — pass Database generic
    │   │   └── storage.ts                          # NEW — upload helper
    │   └── validations/
    │       ├── restaurant.ts                       # NEW
    │       ├── staff.ts                            # NEW
    │       └── menu.ts                             # NEW
    │
    ├── components/
    │   ├── ui/                                     # NEW shadcn installs
    │   │   ├── tabs.tsx
    │   │   ├── select.tsx
    │   │   ├── textarea.tsx
    │   │   ├── switch.tsx
    │   │   ├── tooltip.tsx
    │   │   ├── separator.tsx
    │   │   └── sheet.tsx
    │   └── shared/
    │       ├── locale-tabs.tsx                     # NEW
    │       ├── image-upload.tsx                    # NEW
    │       ├── confirm-dialog.tsx                  # NEW
    │       └── sortable-list.tsx                   # NEW — dnd-kit wrapper
    │
    └── app/
        └── [locale]/
            └── dashboard/
                ├── layout.tsx                      # MODIFIED — sidebar shell
                ├── page.tsx                        # MODIFIED — overview cards
                ├── _components/
                │   ├── sidebar.tsx                 # client
                │   ├── nav-link.tsx                # client
                │   └── user-menu.tsx               # client (sign out)
                ├── settings/
                │   ├── page.tsx                    # server
                │   ├── _form.tsx                   # client
                │   └── actions.ts                  # 'use server'
                ├── staff/
                │   ├── page.tsx                    # server
                │   ├── _members-table.tsx          # server
                │   ├── _invite-dialog.tsx          # client
                │   └── actions.ts                  # 'use server'
                └── menu/
                    ├── page.tsx                    # server — categories list
                    ├── _categories-board.tsx       # client — drag-reorder
                    ├── _category-dialog.tsx       # client — create/edit
                    ├── actions.ts                  # 'use server' — categories
                    └── [categoryId]/
                        ├── page.tsx                # server — items list
                        ├── _items-board.tsx        # client — drag-reorder
                        ├── _item-dialog.tsx        # client — create/edit
                        └── actions.ts              # 'use server' — items
```

---

## Task 1: Install Phase 2 dependencies

**Files:** `package.json` (modified)

- [ ] **Step 1: Install dnd-kit**

```bash
npm install @dnd-kit/core@^6.3.1 @dnd-kit/sortable@^10.0.0 @dnd-kit/utilities@^3.2.2
```

- [ ] **Step 2: Install shadcn components**

```bash
npx shadcn@2.3.0 add tabs select textarea switch tooltip separator sheet
```

> **Critical:** After install, shadcn may have written to `globals.css` and `tailwind.config.ts`. Check both files — if they were modified, revert with `git checkout`. The new component files in `src/components/ui/` are what we want; the config changes are not.

- [ ] **Step 3: Customize new shadcn components to use design system tokens**

Apply the same token swap pattern used in Phase 1: replace `bg-primary`, `text-primary-foreground`, `bg-secondary`, `border-input`, `ring-ring`, etc. with our `bg-accent`, `text-accent-fg`, `bg-surface`, `border-border`, `ring-accent`. Spot-check each of the 7 new files.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json src/components/ui/
git commit -m "chore: install dnd-kit + Phase 2 shadcn components, customize tokens"
```

---

## Task 2: Generate Supabase database types

**Files:** `src/types/database.ts` (new), `src/lib/supabase/client.ts` + `server.ts` (modified)

- [ ] **Step 1: Generate types via MCP**

Have the controller call the Supabase MCP `generate_typescript_types` for project `rgehwmaqzcghufkbzgia`. Write the result to `src/types/database.ts`. Or if you don't have MCP access:

```bash
npx supabase gen types typescript --project-id rgehwmaqzcghufkbzgia > src/types/database.ts
```

- [ ] **Step 2: Wire `Database` generic into the Supabase client factories**

Modify `src/lib/supabase/client.ts`:
```typescript
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@/types/database'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
}
```

Same change in `src/lib/supabase/server.ts`: `createServerClient<Database>(...)`. Same in `src/middleware.ts` and `src/app/api/auth/callback/route.ts` for the inline clients.

- [ ] **Step 3: Remove the `as string` casts in `src/app/[locale]/admin/page.tsx`**

Now that types are generated, the `subscription_status` and `subscription_tier` casts can be deleted.

- [ ] **Step 4: Commit**

```bash
git add src/types/ src/lib/supabase/ src/middleware.ts src/app/api/auth/callback/route.ts src/app/[locale]/admin/page.tsx
git commit -m "feat: generate Supabase types, wire Database generic into clients, drop string casts"
```

---

## Task 3: Phase 2 schema migration

**Files:** `supabase/migrations/0004_phase2_invites_storage.sql` (new)

The migration needs to: (a) create `restaurant_invites`, (b) add a `handle_new_user` trigger on `auth.users` that materializes invites, (c) create a `menu-images` storage bucket with RLS policies.

- [ ] **Step 1: Write the migration**

```sql
-- ============================================================
-- ScanEat — Phase 2: Invites + Storage
-- ============================================================

-- ─── restaurant_invites ───────────────────────────────────

CREATE TABLE public.restaurant_invites (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('kitchen', 'waiter')),
  invited_by    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at    TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(restaurant_id, email)
);

CREATE INDEX idx_restaurant_invites_restaurant_id ON public.restaurant_invites(restaurant_id);
CREATE INDEX idx_restaurant_invites_email          ON public.restaurant_invites(email);

ALTER TABLE public.restaurant_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owners_manage_invites" ON public.restaurant_invites
  FOR ALL
  USING (public.is_restaurant_owner(restaurant_id))
  WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- ─── Trigger: materialize invites when invitee signs up ───

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.restaurant_members (restaurant_id, user_id, role, invited_email, invited_at, joined_at)
  SELECT i.restaurant_id, NEW.id, i.role, i.email, i.created_at, NOW()
  FROM public.restaurant_invites i
  WHERE LOWER(i.email) = LOWER(NEW.email)
    AND i.expires_at > NOW()
  ON CONFLICT (restaurant_id, user_id) DO NOTHING;

  DELETE FROM public.restaurant_invites
  WHERE LOWER(email) = LOWER(NEW.email);

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Storage bucket: menu-images ──────────────────────────

INSERT INTO storage.buckets (id, name, public)
VALUES ('menu-images', 'menu-images', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Public read
CREATE POLICY "menu_images_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'menu-images');

-- Owner can write to {restaurant_id}/...
CREATE POLICY "menu_images_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'menu-images'
    AND public.is_restaurant_owner((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "menu_images_owner_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'menu-images'
    AND public.is_restaurant_owner((storage.foldername(name))[1]::uuid)
  );

CREATE POLICY "menu_images_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'menu-images'
    AND public.is_restaurant_owner((storage.foldername(name))[1]::uuid)
  );
```

- [ ] **Step 2: Apply via MCP** (`apply_migration` with name `phase2_invites_storage`) or paste into the Supabase SQL editor.

- [ ] **Step 3: Run security advisors**

After applying, ask the controller to run `get_advisors` for both `security` and `performance`. Expect new warnings only on the storage policies (acceptable — Supabase Storage RLS is just policy-based RBAC).

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0004_phase2_invites_storage.sql
git commit -m "feat: add restaurant_invites table, handle_new_user trigger, menu-images storage bucket + RLS"
```

---

## Task 4: Storage upload helper + ImageUpload component

**Files:**
- `src/lib/supabase/storage.ts` (new)
- `src/components/shared/image-upload.tsx` (new)

- [ ] **Step 1: `src/lib/supabase/storage.ts`**

```typescript
import { createClient } from './client'

export async function uploadMenuImage(
  restaurantId: string,
  file: File,
): Promise<{ url: string; path: string } | { error: string }> {
  const supabase = createClient()
  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
    return { error: 'Unsupported image format' }
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: 'Image must be under 5 MB' }
  }
  const path = `${restaurantId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from('menu-images')
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (error) return { error: error.message }

  const { data: pub } = supabase.storage.from('menu-images').getPublicUrl(path)
  return { url: pub.publicUrl, path }
}

export async function deleteMenuImage(path: string) {
  const supabase = createClient()
  return supabase.storage.from('menu-images').remove([path])
}
```

- [ ] **Step 2: `src/components/shared/image-upload.tsx`**

A controlled component: accepts `value` (current URL or null), `onChange(url, path)`, `restaurantId`. Shows a square preview tile that's either:
- Empty: dashed border, "Upload image" label, click to open file picker
- Filled: image preview with hover-to-delete X button

Uses `uploadMenuImage` on file pick. Shows a Skeleton during upload. Calls `onChange(url, path)` when done; calls `onChange(null, null)` on delete.

```typescript
'use client'

import { useState } from 'react'
import { Upload, X } from 'lucide-react'
import { uploadMenuImage, deleteMenuImage } from '@/lib/supabase/storage'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface Props {
  restaurantId: string
  value: string | null
  path: string | null
  onChange: (url: string | null, path: string | null) => void
  className?: string
}

export function ImageUpload({ restaurantId, value, path, onChange, className }: Props) {
  const [uploading, setUploading] = useState(false)

  async function handleFile(file: File) {
    setUploading(true)
    const result = await uploadMenuImage(restaurantId, file)
    setUploading(false)
    if ('error' in result) {
      toast.error(result.error)
      return
    }
    onChange(result.url, result.path)
  }

  async function handleDelete() {
    if (path) await deleteMenuImage(path)
    onChange(null, null)
  }

  if (uploading) {
    return <Skeleton className={cn('h-32 w-32 rounded-md', className)} />
  }

  if (value) {
    return (
      <div className={cn('relative h-32 w-32 overflow-hidden rounded-md border border-border group', className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt="" className="h-full w-full object-cover" />
        <button
          type="button"
          onClick={handleDelete}
          className="absolute end-1 top-1 rounded-full bg-fg/70 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
          aria-label="Remove image"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    )
  }

  return (
    <label className={cn(
      'flex h-32 w-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border bg-bg/50 text-fg-muted transition-colors hover:border-border-strong hover:text-fg',
      className,
    )}>
      <Upload className="h-5 w-5" strokeWidth={1.5} />
      <span className="text-xs">Upload</span>
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleFile(f)
        }}
      />
    </label>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add src/lib/supabase/storage.ts src/components/shared/image-upload.tsx
git commit -m "feat: add menu image upload helper + ImageUpload component"
```

---

## Task 5: LocaleTabs component (localized JSONB editor)

**Files:** `src/components/shared/locale-tabs.tsx` (new)

A controlled component for editing `JSONB` text fields keyed by locale. Renders shadcn Tabs with one tab per locale (`ar-MA`, `fr`, `en`). Each tab contains a single `Input` or `Textarea` controlled by the parent.

- [ ] **Step 1: Create the file**

```typescript
'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const LOCALES = [
  { code: 'ar-MA', label: 'العربية', dir: 'rtl' as const },
  { code: 'fr',   label: 'Français', dir: 'ltr' as const },
  { code: 'en',   label: 'English',  dir: 'ltr' as const },
]

type LocaleValue = Partial<Record<'ar-MA' | 'fr' | 'en', string>>

interface Props {
  value: LocaleValue
  onChange: (value: LocaleValue) => void
  defaultLocale: 'ar-MA' | 'fr' | 'en'
  renderInput: (props: {
    locale: string
    dir: 'ltr' | 'rtl'
    value: string
    onChange: (v: string) => void
  }) => React.ReactNode
  className?: string
}

export function LocaleTabs({ value, onChange, defaultLocale, renderInput, className }: Props) {
  return (
    <Tabs defaultValue={defaultLocale} className={cn('w-full', className)}>
      <TabsList>
        {LOCALES.map((l) => (
          <TabsTrigger key={l.code} value={l.code}>
            {l.label}
            {l.code === defaultLocale && <span className="ms-1 text-xs text-fg-muted">·</span>}
          </TabsTrigger>
        ))}
      </TabsList>
      {LOCALES.map((l) => (
        <TabsContent key={l.code} value={l.code} className="pt-3">
          {renderInput({
            locale: l.code,
            dir: l.dir,
            value: value[l.code as keyof LocaleValue] ?? '',
            onChange: (v) => onChange({ ...value, [l.code]: v }),
          })}
        </TabsContent>
      ))}
    </Tabs>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/shared/locale-tabs.tsx
git commit -m "feat: add LocaleTabs component for editing JSONB localized text fields"
```

---

## Task 6: Sortable list wrapper (dnd-kit)

**Files:** `src/components/shared/sortable-list.tsx` (new)

A reusable wrapper around `@dnd-kit` that handles the sensors, collision detection, and `onReorder` callback.

- [ ] **Step 1: Create the file**

```typescript
'use client'

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'

interface SortableItemProps {
  id: string
  children: React.ReactNode
}

export function SortableItem({ id, children }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
      className="flex items-center gap-2"
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none p-1 text-fg-subtle hover:text-fg-muted"
        aria-label="Drag to reorder"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="flex-1">{children}</div>
    </div>
  )
}

interface SortableListProps<T extends { id: string }> {
  items: T[]
  onReorder: (items: T[]) => void
  children: (item: T) => React.ReactNode
}

export function SortableList<T extends { id: string }>({ items, onReorder, children }: SortableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex((i) => i.id === active.id)
      const newIndex = items.findIndex((i) => i.id === over.id)
      onReorder(arrayMove(items, oldIndex, newIndex))
    }
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2">
          {items.map((item) => (
            <SortableItem key={item.id} id={item.id}>
              {children(item)}
            </SortableItem>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/shared/sortable-list.tsx
git commit -m "feat: add SortableList wrapper around dnd-kit (keyboard-accessible)"
```

---

## Task 7: ConfirmDialog component

**Files:** `src/components/shared/confirm-dialog.tsx` (new)

Reusable confirmation dialog for destructive actions (delete category, remove staff, etc.).

- [ ] **Step 1: Create the file**

```typescript
'use client'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
  destructive?: boolean
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  destructive,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{cancelLabel}</Button>
          <Button
            variant={destructive ? 'destructive' : 'primary'}
            onClick={async () => {
              await onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/shared/confirm-dialog.tsx
git commit -m "feat: add ConfirmDialog for destructive actions"
```

---

## Task 8: Dashboard sidebar shell

**Files:**
- `src/app/[locale]/dashboard/layout.tsx` (modified — replace stub guard with full shell)
- `src/app/[locale]/dashboard/_components/sidebar.tsx` (new)
- `src/app/[locale]/dashboard/_components/nav-link.tsx` (new)
- `src/app/[locale]/dashboard/_components/user-menu.tsx` (new)
- `src/app/[locale]/dashboard/_sign-out-button.tsx` (delete — replaced by user-menu)

The layout fetches the user + their primary restaurant once, passes it to the sidebar. Nav items: Overview, Menu, Staff, Settings. User menu at the bottom: avatar + email + sign out.

Mobile: sidebar hidden by default, accessed via Sheet trigger in a top header.

- [ ] **Step 1: Refactor `dashboard/layout.tsx`**

```typescript
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from './_components/sidebar'

export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/${locale}/sign-in`)

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, name, default_locale')
    .order('created_at', { ascending: true })

  const restaurant = restaurants?.[0]
  if (!restaurant) redirect(`/${locale}/onboarding`)

  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar restaurant={restaurant} userEmail={user.email!} locale={locale} />
      <div className="flex-1">
        <main className="mx-auto max-w-5xl p-6">{children}</main>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Build `_components/sidebar.tsx`**

Client component. Static nav with active-state highlighting (use `usePathname`). Includes the user menu at the bottom.

```typescript
'use client'

import { LayoutDashboard, UtensilsCrossed, Users, Settings } from 'lucide-react'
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
        <NavLink href={base}              icon={LayoutDashboard}  label="Overview" />
        <NavLink href={`${base}/menu`}    icon={UtensilsCrossed}  label="Menu" />
        <NavLink href={`${base}/staff`}   icon={Users}            label="Staff" />
        <NavLink href={`${base}/settings`} icon={Settings}        label="Settings" />
      </nav>
      <UserMenu email={userEmail} locale={locale} />
    </aside>
  )
}
```

- [ ] **Step 3: Build `_components/nav-link.tsx`**

```typescript
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  href: string
  icon: LucideIcon
  label: string
}

export function NavLink({ href, icon: Icon, label }: Props) {
  const pathname = usePathname()
  const active = pathname === href || pathname.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm font-medium transition-colors',
        active ? 'bg-accent-subtle text-accent' : 'text-fg-muted hover:bg-fg/5 hover:text-fg',
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={1.75} />
      {label}
    </Link>
  )
}
```

- [ ] **Step 4: Build `_components/user-menu.tsx`**

```typescript
'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/shared/theme-toggle'
import { LocaleSwitcher } from '@/components/shared/locale-switcher'

interface Props {
  email: string
  locale: string
}

export function UserMenu({ email, locale }: Props) {
  const router = useRouter()
  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push(`/${locale}/sign-in`)
    router.refresh()
  }
  return (
    <div className="flex flex-col gap-2 border-t border-border p-3">
      <p className="truncate px-1 text-xs text-fg-muted">{email}</p>
      <div className="flex items-center justify-between gap-1">
        <div className="flex gap-1">
          <ThemeToggle />
          <LocaleSwitcher />
        </div>
        <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Delete the old `_sign-out-button.tsx`**

- [ ] **Step 6: Commit**

```bash
git add "src/app/[locale]/dashboard/"
git commit -m "feat: replace dashboard stub with sidebar shell + nav, theme + locale + sign-out controls"
```

---

## Task 9: Dashboard overview page

**Files:** `src/app/[locale]/dashboard/page.tsx` (modified)

Replaces the stub. Shows three StatCards (table count, menu items count, staff count) and a "Quick actions" section linking to common workflows. The data is queryable in a single SELECT each.

- [ ] **Step 1: Rewrite the page**

```typescript
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import { Card, CardContent } from '@/components/ui/card'
import { UtensilsCrossed, Users, ChefHat } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default async function DashboardOverview({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, name')
    .limit(1)
  const restaurantId = restaurants?.[0]?.id

  const [{ count: itemCount }, { count: staffCount }, { count: tableCount }] = await Promise.all([
    supabase.from('menu_items').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId!),
    supabase.from('restaurant_members').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId!),
    supabase.from('tables').select('id', { count: 'exact', head: true }).eq('restaurant_id', restaurantId!),
  ])

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="A snapshot of your restaurant." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Menu items" value={itemCount ?? 0} icon={UtensilsCrossed} />
        <StatCard label="Staff" value={staffCount ?? 0} icon={Users} />
        <StatCard label="Tables" value={tableCount ?? 0} icon={ChefHat} />
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-3 p-5">
          <Button asChild variant="primary"><Link href={`/${locale}/dashboard/menu`}>Manage menu</Link></Button>
          <Button asChild variant="secondary"><Link href={`/${locale}/dashboard/staff`}>Invite staff</Link></Button>
          <Button asChild variant="secondary"><Link href={`/${locale}/dashboard/settings`}>Restaurant settings</Link></Button>
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add "src/app/[locale]/dashboard/page.tsx"
git commit -m "feat: replace dashboard stub with overview (stat cards + quick actions)"
```

---

## Task 10: Restaurant settings page + Server Action

**Files:**
- `src/lib/validations/restaurant.ts` (new)
- `src/app/[locale]/dashboard/settings/page.tsx` (new)
- `src/app/[locale]/dashboard/settings/_form.tsx` (new — client)
- `src/app/[locale]/dashboard/settings/actions.ts` (new — server action)

- [ ] **Step 1: `src/lib/validations/restaurant.ts`**

```typescript
import { z } from 'zod'

export const restaurantSettingsSchema = z.object({
  name:           z.string().min(1, 'Name is required').max(100),
  default_locale: z.enum(['ar-MA', 'fr', 'en']),
  currency:       z.string().min(2).max(8),
  theme_accent:   z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().or(z.literal('')),
  logo_url:       z.string().url().nullable().or(z.literal('')),
})

export type RestaurantSettingsValues = z.infer<typeof restaurantSettingsSchema>
```

- [ ] **Step 2: `settings/actions.ts`**

```typescript
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { restaurantSettingsSchema, type RestaurantSettingsValues } from '@/lib/validations/restaurant'

export async function updateRestaurant(restaurantId: string, values: RestaurantSettingsValues) {
  const parsed = restaurantSettingsSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createClient()
  const payload = {
    name:           parsed.data.name,
    default_locale: parsed.data.default_locale,
    currency:       parsed.data.currency,
    theme_accent:   parsed.data.theme_accent || null,
    logo_url:       parsed.data.logo_url || null,
  }

  const { error } = await supabase.from('restaurants').update(payload).eq('id', restaurantId)
  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  return { success: true }
}
```

- [ ] **Step 3: `settings/page.tsx`** (server)

```typescript
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { SettingsForm } from './_form'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, default_locale, currency, theme_accent, logo_url')
    .limit(1)
    .single()

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Configure your restaurant." />
      {restaurant && <SettingsForm restaurant={restaurant} />}
    </div>
  )
}
```

- [ ] **Step 4: `settings/_form.tsx`** (client)

```typescript
'use client'

import { useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { restaurantSettingsSchema, type RestaurantSettingsValues } from '@/lib/validations/restaurant'
import { updateRestaurant } from './actions'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'

interface Props {
  restaurant: {
    id: string
    name: string
    default_locale: 'ar-MA' | 'fr' | 'en'
    currency: string
    theme_accent: string | null
    logo_url: string | null
  }
}

export function SettingsForm({ restaurant }: Props) {
  const [pending, startTransition] = useTransition()
  const { register, handleSubmit, formState: { errors } } = useForm<RestaurantSettingsValues>({
    resolver: zodResolver(restaurantSettingsSchema),
    defaultValues: {
      name: restaurant.name,
      default_locale: restaurant.default_locale,
      currency: restaurant.currency,
      theme_accent: restaurant.theme_accent ?? '',
      logo_url: restaurant.logo_url ?? '',
    },
  })

  function onSubmit(values: RestaurantSettingsValues) {
    startTransition(async () => {
      const result = await updateRestaurant(restaurant.id, values)
      if (result.error) toast.error(result.error)
      else toast.success('Settings saved')
    })
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 max-w-md" noValidate>
          <FormField label="Restaurant name" error={errors.name?.message}>
            <Input {...register('name')} error={!!errors.name} />
          </FormField>

          <FormField label="Default menu language" error={errors.default_locale?.message}>
            <select
              {...register('default_locale')}
              className="flex h-11 w-full rounded-xs border border-border bg-surface px-3 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <option value="ar-MA">العربية</option>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </FormField>

          <FormField label="Currency" hint="ISO 4217 code, e.g. MAD" error={errors.currency?.message}>
            <Input {...register('currency')} error={!!errors.currency} />
          </FormField>

          <FormField label="Theme accent (hex)" hint="Override the default terracotta — e.g. #C9501C" error={errors.theme_accent?.message}>
            <Input {...register('theme_accent')} placeholder="#C9501C" error={!!errors.theme_accent} />
          </FormField>

          <FormField label="Logo URL" hint="Public URL of your logo. Upload UI arrives later." error={errors.logo_url?.message}>
            <Input {...register('logo_url')} type="url" error={!!errors.logo_url} />
          </FormField>

          <div>
            <Button type="submit" disabled={pending}>
              {pending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/validations/restaurant.ts "src/app/[locale]/dashboard/settings/"
git commit -m "feat: add restaurant settings page with Server Action and RHF + Zod form"
```

---

## Task 11: Staff list + invite

**Files:**
- `src/lib/validations/staff.ts` (new)
- `src/app/[locale]/dashboard/staff/page.tsx` (new — server)
- `src/app/[locale]/dashboard/staff/_members-table.tsx` (new — server)
- `src/app/[locale]/dashboard/staff/_invite-dialog.tsx` (new — client)
- `src/app/[locale]/dashboard/staff/actions.ts` (new — server)

- [ ] **Step 1: `validations/staff.ts`**

```typescript
import { z } from 'zod'

export const inviteSchema = z.object({
  email: z.string().email(),
  role:  z.enum(['kitchen', 'waiter']),
})

export type InviteValues = z.infer<typeof inviteSchema>
```

- [ ] **Step 2: `staff/actions.ts`**

This server action calls `supabase.auth.admin.inviteUserByEmail()` — that requires the **service role** key, so we instantiate a separate admin client inline.

```typescript
'use server'

import { createClient as createServerClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'
import { inviteSchema, type InviteValues } from '@/lib/validations/staff'
import { revalidatePath } from 'next/cache'

export async function inviteStaff(restaurantId: string, values: InviteValues) {
  const parsed = inviteSchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }

  const supabase = await createServerClient()

  // Authorization: must be owner of the restaurant
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }
  const { data: isOwner } = await supabase.rpc('is_restaurant_owner', { p_restaurant_id: restaurantId })
  if (!isOwner) return { error: 'Forbidden' }

  // Persist the invite
  const { error: insertErr } = await supabase
    .from('restaurant_invites')
    .insert({
      restaurant_id: restaurantId,
      email:         parsed.data.email,
      role:          parsed.data.role,
      invited_by:    user.id,
    })

  if (insertErr) return { error: insertErr.message }

  // Send the magic link via the admin API (service role)
  const admin = createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
  const { error: inviteErr } = await admin.auth.admin.inviteUserByEmail(parsed.data.email)
  if (inviteErr && !inviteErr.message.includes('already been registered')) {
    return { error: inviteErr.message }
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function removeMember(memberId: string) {
  const supabase = await createServerClient()
  const { error } = await supabase.from('restaurant_members').delete().eq('id', memberId)
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function cancelInvite(inviteId: string) {
  const supabase = await createServerClient()
  const { error } = await supabase.from('restaurant_invites').delete().eq('id', inviteId)
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  return { success: true }
}
```

> **Note:** the server action runs on the server — `process.env.SUPABASE_SERVICE_ROLE_KEY` is never sent to the browser. The admin client is short-lived per-request.

- [ ] **Step 3: `staff/page.tsx`** (server)

```typescript
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { MembersTable } from './_members-table'
import { InviteDialog } from './_invite-dialog'

export default async function StaffPage() {
  const supabase = await createClient()
  const { data: restaurant } = await supabase
    .from('restaurants').select('id, name').limit(1).single()
  if (!restaurant) return null

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase
      .from('restaurant_members')
      .select('id, role, joined_at, user_id')
      .eq('restaurant_id', restaurant.id)
      .order('joined_at', { ascending: true }),
    supabase
      .from('restaurant_invites')
      .select('id, email, role, expires_at, created_at')
      .eq('restaurant_id', restaurant.id)
      .order('created_at', { ascending: false }),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff"
        description="Invite kitchen and waiter staff to your restaurant."
        actions={<InviteDialog restaurantId={restaurant.id} trigger={<Button><Plus className="h-4 w-4" /> Invite</Button>} />}
      />
      <MembersTable members={members ?? []} invites={invites ?? []} />
    </div>
  )
}
```

- [ ] **Step 4: `staff/_members-table.tsx`** (server — but contains a client RemoveButton)

Render a single table that combines members + pending invites. Pending invites show a "Pending" badge; members show their role.

```typescript
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { RemoveButton } from './_remove-button'

interface Props {
  members: { id: string; role: string; joined_at: string; user_id: string }[]
  invites: { id: string; email: string; role: string; expires_at: string }[]
}

export function MembersTable({ members, invites }: Props) {
  return (
    <Card>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="px-4 py-3 text-start font-medium text-fg-muted">Identifier</th>
            <th className="px-4 py-3 text-start font-medium text-fg-muted">Role</th>
            <th className="px-4 py-3 text-start font-medium text-fg-muted">Status</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 font-medium text-fg">{m.user_id.slice(0, 8)}…</td>
              <td className="px-4 py-3 text-fg-muted capitalize">{m.role}</td>
              <td className="px-4 py-3"><Badge variant="success">Active</Badge></td>
              <td className="px-4 py-3 text-end">
                {m.role !== 'owner' && <RemoveButton kind="member" id={m.id} />}
              </td>
            </tr>
          ))}
          {invites.map((i) => (
            <tr key={i.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3 font-medium text-fg">{i.email}</td>
              <td className="px-4 py-3 text-fg-muted capitalize">{i.role}</td>
              <td className="px-4 py-3"><Badge variant="info">Pending</Badge></td>
              <td className="px-4 py-3 text-end"><RemoveButton kind="invite" id={i.id} /></td>
            </tr>
          ))}
          {!members.length && !invites.length && (
            <tr><td colSpan={4} className="px-4 py-8 text-center text-fg-muted">No staff yet.</td></tr>
          )}
        </tbody>
      </table>
    </Card>
  )
}
```

> **Note:** `m.user_id.slice(0, 8)` is a placeholder. Joining `auth.users` for emails requires a SECURITY DEFINER helper that returns `user_id, email` for users in your restaurant. Add this to migration 0004 before Task 11 begins:
>
> ```sql
> CREATE OR REPLACE FUNCTION public.get_member_emails(p_restaurant_id UUID)
> RETURNS TABLE(user_id UUID, email TEXT) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
> AS $$
>   SELECT u.id, u.email
>   FROM auth.users u
>   JOIN public.restaurant_members m ON m.user_id = u.id
>   WHERE m.restaurant_id = p_restaurant_id
>     AND public.is_restaurant_owner(p_restaurant_id);
> $$;
> GRANT EXECUTE ON FUNCTION public.get_member_emails(UUID) TO authenticated;
> ```
>
> Then call `supabase.rpc('get_member_emails', { p_restaurant_id: ... })` in the page and join with `members` by `user_id`. Update Task 3's migration to include this.

- [ ] **Step 5: `staff/_remove-button.tsx`** (client)

```typescript
'use client'

import { useState, useTransition } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { removeMember, cancelInvite } from './actions'

interface Props { kind: 'member' | 'invite'; id: string }

export function RemoveButton({ kind, id }: Props) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  function onConfirm() {
    startTransition(async () => {
      const result = kind === 'member' ? await removeMember(id) : await cancelInvite(id)
      if (result.error) toast.error(result.error)
      else toast.success(kind === 'member' ? 'Member removed' : 'Invite cancelled')
    })
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} disabled={pending}>
        <Trash2 className="h-4 w-4 text-fg-muted" />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={kind === 'member' ? 'Remove this member?' : 'Cancel this invite?'}
        description="This action cannot be undone."
        confirmLabel={kind === 'member' ? 'Remove' : 'Cancel invite'}
        onConfirm={onConfirm}
        destructive
      />
    </>
  )
}
```

- [ ] **Step 6: `staff/_invite-dialog.tsx`** (client)

```typescript
'use client'

import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { inviteSchema, type InviteValues } from '@/lib/validations/staff'
import { inviteStaff } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'

interface Props { restaurantId: string; trigger: React.ReactNode }

export function InviteDialog({ restaurantId, trigger }: Props) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { role: 'kitchen' },
  })

  function onSubmit(values: InviteValues) {
    startTransition(async () => {
      const result = await inviteStaff(restaurantId, values)
      if (result.error) { toast.error(result.error); return }
      toast.success(`Invite sent to ${values.email}`)
      reset()
      setOpen(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite staff</DialogTitle>
          <DialogDescription>Send a magic-link invite by email.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <FormField label="Email" error={errors.email?.message}>
            <Input type="email" autoComplete="email" {...register('email')} error={!!errors.email} />
          </FormField>
          <FormField label="Role" error={errors.role?.message}>
            <select
              {...register('role')}
              className="flex h-11 w-full rounded-xs border border-border bg-surface px-3 text-sm text-fg"
            >
              <option value="kitchen">Kitchen</option>
              <option value="waiter">Waiter</option>
            </select>
          </FormField>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send invite'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 7: Commit**

```bash
git add src/lib/validations/staff.ts "src/app/[locale]/dashboard/staff/"
git commit -m "feat: add staff list, invite dialog (admin invite), remove member/invite actions"
```

---

## Task 12: Menu — categories list + drag-reorder + create

**Files:**
- `src/lib/validations/menu.ts` (new)
- `src/app/[locale]/dashboard/menu/page.tsx` (new — server)
- `src/app/[locale]/dashboard/menu/_categories-board.tsx` (new — client)
- `src/app/[locale]/dashboard/menu/_category-dialog.tsx` (new — client)
- `src/app/[locale]/dashboard/menu/actions.ts` (new — server)

- [ ] **Step 1: `validations/menu.ts`**

```typescript
import { z } from 'zod'

const localizedText = z.object({
  'ar-MA': z.string().optional(),
  fr:      z.string().optional(),
  en:      z.string().optional(),
}).refine((v) => Object.values(v).some((s) => s && s.trim().length > 0), {
  message: 'At least one language required',
})

export const categorySchema = z.object({
  name:      localizedText,
  is_active: z.boolean().default(true),
})

export const itemSchema = z.object({
  category_id:  z.string().uuid().nullable(),
  name:         localizedText,
  description:  z.object({
    'ar-MA': z.string().optional(),
    fr:      z.string().optional(),
    en:      z.string().optional(),
  }).optional(),
  price:        z.number().min(0),
  image_url:    z.string().url().nullable().or(z.literal('')),
  image_path:   z.string().nullable().or(z.literal('')),
  is_available: z.boolean().default(true),
})

export type CategoryValues = z.infer<typeof categorySchema>
export type ItemValues     = z.infer<typeof itemSchema>
```

- [ ] **Step 2: `menu/actions.ts`**

```typescript
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { categorySchema, type CategoryValues } from '@/lib/validations/menu'

export async function createCategory(restaurantId: string, values: CategoryValues) {
  const parsed = categorySchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }
  const supabase = await createClient()
  const { count } = await supabase
    .from('menu_categories').select('id', { count: 'exact', head: true })
    .eq('restaurant_id', restaurantId)
  const { error } = await supabase.from('menu_categories').insert({
    restaurant_id: restaurantId,
    name:          parsed.data.name,
    is_active:     parsed.data.is_active,
    display_order: count ?? 0,
  })
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function updateCategory(id: string, values: CategoryValues) {
  const parsed = categorySchema.safeParse(values)
  if (!parsed.success) return { error: 'Invalid input' }
  const supabase = await createClient()
  const { error } = await supabase.from('menu_categories').update({
    name:      parsed.data.name,
    is_active: parsed.data.is_active,
  }).eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function deleteCategory(id: string) {
  const supabase = await createClient()
  const { error } = await supabase.from('menu_categories').delete().eq('id', id)
  if (error) return { error: error.message }
  revalidatePath('/', 'layout')
  return { success: true }
}

export async function reorderCategories(orderedIds: string[]) {
  const supabase = await createClient()
  // Batch UPDATEs — RLS guarantees the user can only update categories they own
  const updates = orderedIds.map((id, idx) =>
    supabase.from('menu_categories').update({ display_order: idx }).eq('id', id)
  )
  await Promise.all(updates)
  revalidatePath('/', 'layout')
  return { success: true }
}
```

- [ ] **Step 3: `menu/page.tsx`** (server)

```typescript
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { CategoriesBoard } from './_categories-board'
import { CategoryDialog } from './_category-dialog'

export default async function MenuPage() {
  const supabase = await createClient()
  const { data: restaurant } = await supabase
    .from('restaurants').select('id, default_locale').limit(1).single()
  if (!restaurant) return null

  const { data: categories } = await supabase
    .from('menu_categories')
    .select('id, name, is_active, display_order')
    .eq('restaurant_id', restaurant.id)
    .order('display_order')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu"
        description="Organize your menu by category. Drag to reorder."
        actions={
          <CategoryDialog
            restaurantId={restaurant.id}
            defaultLocale={restaurant.default_locale}
            trigger={<Button><Plus className="h-4 w-4" /> New category</Button>}
          />
        }
      />
      <CategoriesBoard
        restaurantId={restaurant.id}
        defaultLocale={restaurant.default_locale}
        initialCategories={categories ?? []}
      />
    </div>
  )
}
```

- [ ] **Step 4: `menu/_categories-board.tsx`** (client — drag-reorder)

```typescript
'use client'

import { useOptimistic, useState, useTransition } from 'react'
import Link from 'next/link'
import { ChevronEnd, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SortableList } from '@/components/shared/sortable-list'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { CategoryDialog } from './_category-dialog'
import { reorderCategories, deleteCategory } from './actions'

type Category = {
  id: string
  name: Record<string, string>
  is_active: boolean
  display_order: number
}

interface Props {
  restaurantId: string
  defaultLocale: 'ar-MA' | 'fr' | 'en'
  initialCategories: Category[]
}

export function CategoriesBoard({ restaurantId, defaultLocale, initialCategories }: Props) {
  const [categories, setCategories] = useState(initialCategories)
  const [, startTransition] = useTransition()
  const [editing, setEditing] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)

  function handleReorder(next: Category[]) {
    setCategories(next)  // optimistic
    startTransition(async () => {
      const result = await reorderCategories(next.map((c) => c.id))
      if (result.error) {
        toast.error('Failed to reorder')
        setCategories(initialCategories)  // rollback
      }
    })
  }

  if (!categories.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-fg-muted">
          No categories yet. Click "New category" to get started.
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <SortableList items={categories} onReorder={handleReorder}>
        {(category) => (
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <Link
                href={`/dashboard/menu/${category.id}`}
                className="flex-1 font-medium text-fg hover:text-accent transition-colors"
              >
                {category.name[defaultLocale] || Object.values(category.name)[0] || 'Untitled'}
              </Link>
              {!category.is_active && <Badge variant="default">Hidden</Badge>}
              <Button variant="ghost" size="sm" onClick={() => setEditing(category)} aria-label="Edit">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDeleting(category)} aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}
      </SortableList>

      {editing && (
        <CategoryDialog
          restaurantId={restaurantId}
          defaultLocale={defaultLocale}
          category={editing}
          open={true}
          onOpenChange={(o) => !o && setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this category?"
        description="Items in this category will become uncategorized but will not be deleted."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleting) return
          const result = await deleteCategory(deleting.id)
          if (result.error) toast.error(result.error)
          else {
            toast.success('Category deleted')
            setCategories(categories.filter((c) => c.id !== deleting.id))
          }
        }}
      />
    </>
  )
}
```

> **Note:** the `Link` href above (`/dashboard/menu/${category.id}`) is missing the locale prefix. Inject the locale via `useParams` or pass it down from the page.

- [ ] **Step 5: `menu/_category-dialog.tsx`** (client — create + edit)

Reusable dialog for both create and edit modes. Uses `LocaleTabs` for the localized name field.

```typescript
'use client'

import { useState, useTransition, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { categorySchema, type CategoryValues } from '@/lib/validations/menu'
import { createCategory, updateCategory } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { LocaleTabs } from '@/components/shared/locale-tabs'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'

interface Props {
  restaurantId: string
  defaultLocale: 'ar-MA' | 'fr' | 'en'
  category?: { id: string; name: Record<string, string>; is_active: boolean }
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function CategoryDialog({ restaurantId, defaultLocale, category, trigger, open: openProp, onOpenChange }: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const [pending, startTransition] = useTransition()

  const { control, handleSubmit, register, reset, formState: { errors } } =
    useForm<CategoryValues>({
      resolver: zodResolver(categorySchema),
      defaultValues: {
        name: (category?.name as CategoryValues['name']) ?? {},
        is_active: category?.is_active ?? true,
      },
    })

  useEffect(() => {
    if (open && category) {
      reset({ name: category.name as CategoryValues['name'], is_active: category.is_active })
    } else if (open && !category) {
      reset({ name: {}, is_active: true })
    }
  }, [open, category, reset])

  function onSubmit(values: CategoryValues) {
    startTransition(async () => {
      const result = category
        ? await updateCategory(category.id, values)
        : await createCategory(restaurantId, values)
      if (result.error) toast.error(result.error)
      else {
        toast.success(category ? 'Category updated' : 'Category created')
        setOpen(false)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <LocaleTabs
                value={field.value}
                onChange={field.onChange}
                defaultLocale={defaultLocale}
                renderInput={({ dir, value, onChange }) => (
                  <Input dir={dir} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Category name" />
                )}
              />
            )}
          />
          {errors.name && <p className="text-sm text-danger">{errors.name.message as string}</p>}
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('is_active')} />
            <span className="text-sm">Visible on the menu</span>
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 6: Commit**

```bash
git add src/lib/validations/menu.ts "src/app/[locale]/dashboard/menu/"
git commit -m "feat: menu categories — list, create/edit dialog, drag-reorder, delete"
```

---

## Task 13: Menu items per category

**Files:**
- `src/app/[locale]/dashboard/menu/[categoryId]/page.tsx` (new — server)
- `src/app/[locale]/dashboard/menu/[categoryId]/_items-board.tsx` (new — client)
- `src/app/[locale]/dashboard/menu/[categoryId]/_item-dialog.tsx` (new — client)
- `src/app/[locale]/dashboard/menu/[categoryId]/actions.ts` (new — server)

Mirrors the categories pattern but with more fields per item (name, description, price, image, availability).

- [ ] **Step 1: `actions.ts`** — `createItem`, `updateItem`, `deleteItem`, `reorderItems`. Same shape as categories actions, but operates on `menu_items` and writes the `restaurant_id` derived from the category's parent.

- [ ] **Step 2: `page.tsx`** — Fetches the category and its items. Title is the category name in the default locale.

- [ ] **Step 3: `_items-board.tsx`** — Same drag-reorder pattern. Each item card shows the image thumbnail (or placeholder), name, price (formatted with `formatPrice`), availability badge.

- [ ] **Step 4: `_item-dialog.tsx`** — Bigger form. `LocaleTabs` for name and description, price `Input type="number" step="0.01"`, `ImageUpload` component, availability `Switch`.

- [ ] **Step 5: Commit**

```bash
git add "src/app/[locale]/dashboard/menu/[categoryId]/"
git commit -m "feat: menu items — list, create/edit with image upload, drag-reorder, delete"
```

> The exact code is structurally identical to Task 12 plus additional fields. The implementing subagent should look at the categories implementation for reference and ask clarifying questions before deviating.

---

## Task 14: Polish + verification

**Files:** any pages that need empty-state, loading-state, or error-handling improvements.

- [ ] **Step 1: Empty states**
  - Menu page: "No categories yet" empty state already in place (`_categories-board.tsx`)
  - Items page: "No items in this category" via `EmptyState` shared component
  - Staff page: "No staff yet" already in `_members-table.tsx`

- [ ] **Step 2: Loading states**
  - Add `loading.tsx` files for `dashboard/menu`, `dashboard/menu/[categoryId]`, `dashboard/staff`, `dashboard/settings` — each renders a Skeleton placeholder matching the page's content shape.

- [ ] **Step 3: Build + lint**

```bash
npm run lint
npm run build
```

Fix any errors.

- [ ] **Step 4: Smoke test (browser)**
- [ ] Sign in
- [ ] Visit `/fr/dashboard` — overview shows correct counts
- [ ] `/fr/dashboard/settings` — change name, save, see toast, see new name in sidebar
- [ ] `/fr/dashboard/staff` — open invite dialog, send invite to a real second email, see pending invite
- [ ] Sign out, sign up with the invited email, sign back in as owner — invitee should now appear as Active
- [ ] `/fr/dashboard/menu` — create category in fr only, then in ar-MA too, edit, drag to reorder, delete
- [ ] Open a category — create an item with name/description in 2 locales, set price, upload an image, save
- [ ] Refresh — order persists, image renders
- [ ] `/ar-MA/dashboard/menu` — same page in RTL, sidebar flips correctly

- [ ] **Step 5: Premium Feel test for Phase 2**
- [ ] Sidebar feels distinct from the main content (border, slight elevation), not "stuck on"
- [ ] Drag handle (GripVertical icon) is subtle until hover
- [ ] Image upload tile has a clear empty/filled/uploading state
- [ ] Locale tabs don't break the visual rhythm of the form
- [ ] Toasts appear in the correct corner for the locale (already handled by `Toaster` in locale layout)
- [ ] Dark mode works across every new page

- [ ] **Step 6: Re-run security advisors**

After all DB writes have happened in dev, run `get_advisors security` again and confirm no new criticals appeared.

- [ ] **Step 7: Final commit**

```bash
git add .
git commit -m "feat: Phase 2 polish — loading states, empty states; Phase 2 complete"
```

---

## Verification

### Premium Feel Test — Phase 2

- [ ] Sidebar uses `border-e` (logical, RTL-aware) not `border-r`
- [ ] Active nav item uses `bg-accent-subtle text-accent`, inactive uses `text-fg-muted`
- [ ] Sidebar header section is visually separated from nav by a subtle border
- [ ] Image upload tile is `h-32 w-32` minimum, square, with dashed border in empty state
- [ ] Locale tabs use the standard `Tabs` component — active tab uses accent underline or background
- [ ] All Server Action mutations show a Sonner toast on success and on error
- [ ] All destructive actions are gated by `ConfirmDialog`
- [ ] Drag-and-drop has a subtle drop shadow / opacity on the dragging element

### Security Checklist

- [ ] All Server Actions verify the calling user has access to the target restaurant before mutating (use `is_restaurant_owner` RPC for owner-gated mutations)
- [ ] Service role key is only ever used inside `'use server'` files (`staff/actions.ts` for invites)
- [ ] Storage bucket policies prevent writes outside the user's own `{restaurant_id}/...` path
- [ ] No new SECURITY DEFINER functions exposed to anon (run `get_advisors security`)
- [ ] Form validation uses Zod on both the client (RHF resolver) AND the server action (`safeParse` before write)

---

## What comes next (Phase 3)

Phase 3 is the **public menu**: anon-accessible QR scan flow. Customer scans → `/menu/[qrToken]` → calls `get_menu_by_qr_token` RPC → renders a beautiful, fast-loading menu in the restaurant's default locale (with a locale switcher). Plus tables management for owners (create/print QR codes). Plus the order placement flow into the `orders` + `order_items` tables (likely also via a SECURITY DEFINER RPC `create_order` for anon).

Start Phase 3 only after the owner can sign in, manage their menu end-to-end, and the dashboard passes the Premium Feel Test.
