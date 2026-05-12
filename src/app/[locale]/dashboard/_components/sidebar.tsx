'use client'

import { LayoutDashboard, UtensilsCrossed, QrCode, Users, Settings, ChefHat, ConciergeBell, BarChart3, ClipboardList, Shield } from 'lucide-react'
import { NavLink } from './nav-link'
import { UserMenu } from './user-menu'

interface Props {
  restaurant: { id: string; name: string }
  userEmail: string
  locale: string
  isPlatformAdmin?: boolean
}

export function Sidebar({ restaurant, userEmail, locale, isPlatformAdmin }: Props) {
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
        <NavLink href={base}                        icon={LayoutDashboard} label="Overview" />
        <NavLink href={`${base}/menu`}              icon={UtensilsCrossed} label="Menu" />
        <NavLink href={`${base}/tables`}            icon={QrCode}          label="Tables" />
        <NavLink href={`${base}/staff`}             icon={Users}           label="Staff" />
        <NavLink href={`${base}/analytics`}         icon={BarChart3}       label="Analytics" />
        <NavLink href={`${base}/orders`}            icon={ClipboardList}   label="Orders" />
        <NavLink href={`${base}/settings`}          icon={Settings}        label="Settings" />
        <div className="my-1 border-t border-border" />
        <NavLink href={`/${locale}/kitchen`} icon={ChefHat}        label="Kitchen view" />
        <NavLink href={`/${locale}/waiter`}  icon={ConciergeBell}  label="Waiter view" />
        {isPlatformAdmin && (
          <>
            <div className="my-1 border-t border-border" />
            <NavLink href={`/${locale}/admin`} icon={Shield} label="Platform admin" />
          </>
        )}
      </nav>
      <UserMenu email={userEmail} locale={locale} />
    </aside>
  )
}
