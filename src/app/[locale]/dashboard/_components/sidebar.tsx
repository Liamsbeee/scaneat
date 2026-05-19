'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useSelectedLayoutSegment } from 'next/navigation'
import { useEffect } from 'react'
import { LayoutDashboard, UtensilsCrossed, QrCode, Users, Settings, ChefHat, ConciergeBell, BarChart3, ClipboardList, Shield, Menu, X, Printer } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { NavLink } from './nav-link'
import { UserMenu } from './user-menu'

interface Props {
  restaurant: { id: string; name: string }
  userEmail: string
  locale: string
  isPlatformAdmin?: boolean
}

function SidebarBody({
  restaurant,
  userEmail,
  locale,
  isPlatformAdmin,
  onNavigate,
}: Props & { onNavigate?: () => void }) {
  const t = useTranslations('dashboard.nav')
  const base = `/${locale}/dashboard`

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-4">
        <p className="text-lg font-semibold text-fg">
          Scan<span className="text-accent">Eat</span>
        </p>
        <p className="mt-1 truncate text-sm text-fg-muted">{restaurant.name}</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3" onClick={onNavigate}>
        <NavLink href={base}                        icon={LayoutDashboard} label={t('overview')} />
        <NavLink href={`${base}/menu`}              icon={UtensilsCrossed} label={t('menu')} />
        <NavLink href={`${base}/tables`}            icon={QrCode}          label={t('tables')} />
        <NavLink href={`${base}/staff`}             icon={Users}           label={t('staff')} />
        <NavLink href={`${base}/analytics`}         icon={BarChart3}       label={t('analytics')} />
        <NavLink href={`${base}/orders`}            icon={ClipboardList}   label={t('orders')} />
        <NavLink href={`${base}/printers`}          icon={Printer}         label={t('printers')} />
        <NavLink href={`${base}/settings`}          icon={Settings}        label={t('settings')} />
        <div className="my-1 border-t border-border" />
        <NavLink href={`/${locale}/kitchen`} icon={ChefHat}       label={t('kitchenView')} />
        <NavLink href={`/${locale}/waiter`}  icon={ConciergeBell} label={t('waiterView')} />
        {isPlatformAdmin && (
          <>
            <div className="my-1 border-t border-border" />
            <NavLink href={`/${locale}/admin`} icon={Shield} label={t('platformAdmin')} />
          </>
        )}
      </nav>
      <UserMenu email={userEmail} locale={locale} />
    </div>
  )
}

export function Sidebar(props: Props) {
  const [open, setOpen] = useState(false)
  // Close the mobile drawer whenever the route changes.
  const segment = useSelectedLayoutSegment()
  useEffect(() => {
    setOpen(false)
  }, [segment])

  return (
    <>
      {/* Mobile top bar — hidden ≥md */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface px-4 py-3 md:hidden">
        <p className="text-base font-semibold text-fg">
          Scan<span className="text-accent">Eat</span>
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          className="flex h-9 w-9 items-center justify-center rounded-md border border-border text-fg-muted transition-colors hover:bg-bg hover:text-fg"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile drawer */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 p-0 md:hidden">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
            className="absolute end-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full text-fg-muted hover:bg-bg hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
          <SidebarBody {...props} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Desktop aside — hidden <md */}
      <aside className="hidden w-60 shrink-0 flex-col border-e border-border bg-surface md:flex">
        <SidebarBody {...props} />
      </aside>
    </>
  )
}
