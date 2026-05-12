'use client'

import { useTranslations } from 'next-intl'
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
  const t = useTranslations('dashboard.nav')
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
        <NavLink href={base}                        icon={LayoutDashboard} label={t('overview')} />
        <NavLink href={`${base}/menu`}              icon={UtensilsCrossed} label={t('menu')} />
        <NavLink href={`${base}/tables`}            icon={QrCode}          label={t('tables')} />
        <NavLink href={`${base}/staff`}             icon={Users}           label={t('staff')} />
        <NavLink href={`${base}/analytics`}         icon={BarChart3}       label={t('analytics')} />
        <NavLink href={`${base}/orders`}            icon={ClipboardList}   label={t('orders')} />
        <NavLink href={`${base}/settings`}          icon={Settings}        label={t('settings')} />
        <div className="my-1 border-t border-border" />
        <NavLink href={`/${locale}/kitchen`} icon={ChefHat}        label={t('kitchenView')} />
        <NavLink href={`/${locale}/waiter`}  icon={ConciergeBell}  label={t('waiterView')} />
        {isPlatformAdmin && (
          <>
            <div className="my-1 border-t border-border" />
            <NavLink href={`/${locale}/admin`} icon={Shield} label={t('platformAdmin')} />
          </>
        )}
      </nav>
      <UserMenu email={userEmail} locale={locale} />
    </aside>
  )
}
