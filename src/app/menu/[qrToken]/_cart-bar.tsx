'use client'

import { useState } from 'react'
import { ShoppingBag, ChevronRight } from 'lucide-react'
import { useCart } from './cart-context'
import { useMenuLocale } from './locale-context'
import { CartSheet } from './_cart-sheet'
import { formatPrice } from '@/lib/utils'

interface Props {
  qrToken: string
  currency: string
}

export function CartBar({ qrToken, currency }: Props) {
  const { itemCount, total } = useCart()
  const { t } = useMenuLocale()
  const [open, setOpen] = useState(false)

  if (itemCount === 0) return <CartSheet open={open} onOpenChange={setOpen} qrToken={qrToken} currency={currency} />

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 animate-fade-in px-3 pb-3 pt-2">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            data-cart-bar
            onClick={() => setOpen(true)}
            className="flex w-full items-center justify-between gap-3 rounded-full bg-gradient-to-r from-accent to-accent-hover px-5 py-4 text-white shadow-lg transition-shadow hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span className="flex items-center gap-2.5 text-sm">
              <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                <ShoppingBag className="h-3.5 w-3.5" />
                <span
                  key={itemCount}
                  className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 animate-scale-in items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-accent nums"
                >
                  {itemCount}
                </span>
              </span>
              <span className="font-medium">
                {itemCount} {itemCount === 1 ? t.item : t.items}
              </span>
            </span>
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <span className="nums">{formatPrice(total, currency)}</span>
              <span className="opacity-70">·</span>
              <span>{t.viewCart}</span>
              <ChevronRight className="h-4 w-4 ms-0.5 rtl:rotate-180" />
            </span>
          </button>
        </div>
      </div>
      <CartSheet open={open} onOpenChange={setOpen} qrToken={qrToken} currency={currency} />
    </>
  )
}
