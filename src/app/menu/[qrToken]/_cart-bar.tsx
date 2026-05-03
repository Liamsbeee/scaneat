'use client'

import { useState } from 'react'
import { ShoppingBag } from 'lucide-react'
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

  if (itemCount === 0) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 bg-accent px-5 py-4 text-accent-fg shadow-lg transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <ShoppingBag className="h-4 w-4" /> {itemCount} {itemCount === 1 ? t.item : t.items}
        </span>
        <span className="text-sm font-semibold nums">{formatPrice(total, currency)} · {t.viewCart}</span>
      </button>
      <CartSheet open={open} onOpenChange={setOpen} qrToken={qrToken} currency={currency} />
    </>
  )
}
