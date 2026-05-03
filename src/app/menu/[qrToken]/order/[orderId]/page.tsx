import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { isLocaleCode, type LocaleCode } from '@/lib/menu-locale'
import { loadMenuMessages } from '../../_messages'
import { OrderConfirmation } from './_order-confirmation'

export const dynamic = 'force-dynamic'

interface OrderStatus {
  order_number: number
  status: string
  total_amount: number
  created_at: string
  acknowledged_at: string | null
  ready_at: string | null
  served_at: string | null
}

export default async function OrderPage({
  params,
}: {
  params: Promise<{ qrToken: string; orderId: string }>
}) {
  const { qrToken, orderId } = await params
  const supabase = await createClient()

  const { data: status, error } = await supabase.rpc('get_order_status', {
    p_order_id: orderId,
    p_qr_token: qrToken,
  })
  if (error || !status) notFound()

  const { data: menuData } = await supabase.rpc('get_menu_by_qr_token', { p_qr_token: qrToken })
  if (!menuData) notFound()
  const menu = menuData as unknown as { restaurant: { default_locale: string; currency: string } }

  const initialLocale: LocaleCode = isLocaleCode(menu.restaurant.default_locale)
    ? menu.restaurant.default_locale
    : 'fr'
  const messages = await loadMenuMessages(initialLocale)

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-md items-center px-4 py-3">
          <Link
            href={`/menu/${qrToken}`}
            className="inline-flex items-center gap-1 text-sm text-fg-muted transition-colors hover:text-fg"
          >
            <ChevronLeft className="h-4 w-4" /> {messages.back}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-md p-4">
        <OrderConfirmation
          qrToken={qrToken}
          orderId={orderId}
          initial={status as unknown as OrderStatus}
          currency={menu.restaurant.currency}
          messages={messages}
        />
      </main>
    </div>
  )
}
