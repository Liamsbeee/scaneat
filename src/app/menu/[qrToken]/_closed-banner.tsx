'use client'

import { Clock, Pause } from 'lucide-react'
import { useMenuLocale } from './locale-context'

interface Props {
  reason: 'paused' | 'closed' | 'inactive' | 'unknown'
  openAt?: string
}

export function ClosedBanner({ reason, openAt }: Props) {
  const { locale } = useMenuLocale()

  const headline =
    locale === 'ar-MA' ? 'مغلق حاليا' : locale === 'en' ? 'Currently closed' : 'Fermé actuellement'

  const sub =
    reason === 'paused'
      ? locale === 'ar-MA'
        ? 'الطلبات متوقفة. حاول لاحقا.'
        : locale === 'en'
        ? 'Orders are paused. Please try again later.'
        : 'Les commandes sont en pause. Réessayez plus tard.'
      : openAt
      ? locale === 'ar-MA'
        ? `إعادة الفتح في ${openAt}`
        : locale === 'en'
        ? `Reopens at ${openAt}`
        : `Réouverture à ${openAt}`
      : locale === 'ar-MA'
      ? 'نحن مغلقون اليوم.'
      : locale === 'en'
      ? 'We are closed today.'
      : 'Nous sommes fermés aujourd’hui.'

  return (
    <div className="sticky top-[57px] z-30 border-y border-warning bg-warning-subtle px-5 py-3">
      <div className="mx-auto flex max-w-md items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning text-white">
          {reason === 'paused' ? <Pause className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">{headline}</p>
          <p className="text-xs text-fg-muted">{sub}</p>
        </div>
      </div>
    </div>
  )
}
