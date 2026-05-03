'use client'

import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { pickLocalized } from '@/lib/menu-locale'
import { formatPrice } from '@/lib/utils'
import { useMenuLocale } from './locale-context'
import { useCart } from './cart-context'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'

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
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ItemSheet({ item, currency, open, onOpenChange }: Props) {
  const { locale, t } = useMenuLocale()
  const { dispatch } = useCart()
  const [qty, setQty] = useState(1)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) {
      setQty(1)
      setNote('')
    }
  }, [open])

  const name = pickLocalized(item.name, locale, 'fr')
  const description = pickLocalized(item.description, locale, 'fr')
  const lineTotal = item.price * qty

  function addToCart() {
    dispatch({
      type: 'ADD',
      line: {
        menu_item_id: item.id,
        name: item.name,
        price: item.price,
        image_url: item.image_url,
        note: note.trim() || undefined,
      },
      quantity: qty,
    })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
        {item.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className="-mx-6 -mt-6 mb-4 h-56 w-[calc(100%+3rem)] object-cover" />
        )}
        <SheetHeader>
          <SheetTitle className="text-start text-xl">{name || '—'}</SheetTitle>
          {description ? (
            <SheetDescription className="text-start text-base text-fg-muted">{description}</SheetDescription>
          ) : null}
        </SheetHeader>

        <div className="mt-4">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.specialRequestPlaceholder}
            rows={2}
          />
        </div>

        <div className="mt-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 rounded-md border border-border bg-surface p-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span aria-live="polite" className="min-w-6 text-center text-sm font-medium nums">{qty}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => setQty((q) => Math.min(99, q + 1))}
              aria-label="Increase"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <Button onClick={addToCart} className="flex-1" size="lg">
            {t.addToCart} · <span className="nums">{formatPrice(lineTotal, currency)}</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
