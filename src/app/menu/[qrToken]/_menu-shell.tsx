'use client'

import type { LocaleCode } from '@/lib/menu-locale'
import { CartProvider } from './cart-context'
import { MenuLocaleProvider } from './locale-context'
import { MenuHeader } from './_menu-header'
import { CategoryTabs } from './_category-tabs'
import { CategorySections } from './_category-sections'
import { CartBar } from './_cart-bar'
import { ServiceFab } from './_service-fab'
import { ClosedBanner } from './_closed-banner'
import type { MenuMessages } from './_messages'

interface MenuData {
  restaurant: {
    id: string
    name: string
    logo_url: string | null
    default_locale: string
    currency: string
    theme_accent: string | null
  }
  table: { id: string; table_number: number; label: string | null; current_status: string }
  categories: Array<{
    id: string
    name: Record<string, string>
    display_order: number
    items: Array<{
      id: string
      name: Record<string, string>
      description: Record<string, string>
      price: number
      image_url: string | null
      is_available: boolean
      display_order: number
    }>
  }>
}

interface Props {
  qrToken: string
  data: MenuData
  initialLocale: LocaleCode
  messages: Record<LocaleCode, MenuMessages>
  openStatus: { open: boolean; reason?: 'paused' | 'closed' | 'inactive' | 'unknown'; open_at?: string }
}

export function MenuShell({ qrToken, data, initialLocale, messages, openStatus }: Props) {
  const visibleCategories = data.categories.filter((c) => c.items.length > 0)

  return (
    <MenuLocaleProvider initialLocale={initialLocale} messages={messages}>
      <CartProvider qrToken={qrToken}>
        <div className="min-h-screen bg-bg pb-32">
          <MenuHeader
            restaurantName={data.restaurant.name}
            logoUrl={data.restaurant.logo_url}
            tableNumber={data.table.table_number}
            tableLabel={data.table.label}
          />
          {!openStatus.open && (
            <ClosedBanner reason={openStatus.reason ?? 'closed'} openAt={openStatus.open_at} />
          )}
          <CategoryTabs categories={visibleCategories} />
          <CategorySections
            categories={visibleCategories}
            currency={data.restaurant.currency}
          />
          {openStatus.open && (
            <>
              <ServiceFab qrToken={qrToken} />
              <CartBar qrToken={qrToken} currency={data.restaurant.currency} />
            </>
          )}
        </div>
      </CartProvider>
    </MenuLocaleProvider>
  )
}
