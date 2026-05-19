import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { isLocaleCode, type LocaleCode } from '@/lib/menu-locale'
import { MenuShell } from './_menu-shell'
import { loadMenuMessages, type MenuMessages } from './_messages'

export const dynamic = 'force-dynamic'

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

export default async function PublicMenuPage({
  params,
}: {
  params: Promise<{ qrToken: string }>
}) {
  const { qrToken } = await params
  const supabase = await createClient()
  const [{ data, error }, { data: openStatus }] = await Promise.all([
    supabase.rpc('get_menu_by_qr_token', { p_qr_token: qrToken }),
    supabase.rpc('get_restaurant_open_status', { p_qr_token: qrToken }),
  ])

  if (error || !data) notFound()

  const menu = data as unknown as MenuData
  const initialLocale: LocaleCode = isLocaleCode(menu.restaurant.default_locale)
    ? menu.restaurant.default_locale
    : 'fr'

  const messages: Record<LocaleCode, MenuMessages> = {
    'ar-MA': await loadMenuMessages('ar-MA'),
    fr:      await loadMenuMessages('fr'),
    en:      await loadMenuMessages('en'),
  }

  const status = (openStatus ?? { open: true }) as {
    open: boolean
    reason?: 'paused' | 'closed' | 'inactive' | 'unknown'
    open_at?: string
  }

  return (
    <MenuShell
      qrToken={qrToken}
      data={menu}
      initialLocale={initialLocale}
      messages={messages}
      openStatus={status}
    />
  )
}
