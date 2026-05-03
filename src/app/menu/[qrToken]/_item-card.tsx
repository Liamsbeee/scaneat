'use client'

import { useState } from 'react'
import { pickLocalized } from '@/lib/menu-locale'
import { formatPrice, cn } from '@/lib/utils'
import { useMenuLocale } from './locale-context'
import { ItemSheet } from './_item-sheet'

interface Item {
  id: string
  name: Record<string, string>
  description: Record<string, string>
  price: number
  image_url: string | null
  is_available: boolean
}

interface Props {
  item: Item
  currency: string
}

export function ItemCard({ item, currency }: Props) {
  const { locale, t } = useMenuLocale()
  const [open, setOpen] = useState(false)

  const name = pickLocalized(item.name, locale, 'fr')
  const description = pickLocalized(item.description, locale, 'fr')

  const card = (
    <div className={cn(
      'flex items-stretch gap-3 rounded-md border border-border bg-surface p-3 text-start transition-colors',
      item.is_available ? 'hover:border-border-strong active:scale-[0.99]' : 'opacity-50',
    )}>
      <div className="flex-1 min-w-0">
        <p className="truncate font-medium text-fg">{name || '—'}</p>
        {description && (
          <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{description}</p>
        )}
        <p className="mt-2 text-sm font-semibold text-fg nums">{formatPrice(item.price, currency)}</p>
      </div>
      {item.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image_url} alt="" className="h-20 w-20 shrink-0 rounded-xs object-cover" />
      ) : null}
    </div>
  )

  if (!item.is_available) {
    return (
      <div className="relative">
        {card}
        <span className="absolute end-2 top-2 rounded-xs bg-fg/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-fg-muted">
          {t.unavailable}
        </span>
      </div>
    )
  }

  return (
    <>
      <button type="button" className="block w-full text-start" onClick={() => setOpen(true)}>
        {card}
      </button>
      <ItemSheet item={item} currency={currency} open={open} onOpenChange={setOpen} />
    </>
  )
}
