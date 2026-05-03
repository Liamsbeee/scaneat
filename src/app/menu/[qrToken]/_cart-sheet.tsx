'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { pickLocalized } from '@/lib/menu-locale'
import { formatPrice } from '@/lib/utils'
import { useCart } from './cart-context'
import { useMenuLocale } from './locale-context'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from '@/components/ui/sheet'
import { placeOrder } from './actions'

interface Props {
  qrToken: string
  currency: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CartSheet({ qrToken, currency, open, onOpenChange }: Props) {
  const { state, dispatch, total } = useCart()
  const { locale, t } = useMenuLocale()
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  function submit() {
    startTransition(async () => {
      const result = await placeOrder({
        qr_token: qrToken,
        items: state.lines.map((l) => ({
          menu_item_id: l.menu_item_id,
          quantity: l.quantity,
          note: l.note,
        })),
        note: state.note.trim() || undefined,
      })
      if (result.error) {
        toast.error(result.error)
        return
      }
      const orderId = result.data!.order_id
      dispatch({ type: 'CLEAR' })
      onOpenChange(false)
      router.push(`/menu/${qrToken}/order/${orderId}`)
    })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="flex max-h-[90vh] flex-col">
        <SheetHeader>
          <SheetTitle className="text-start">{t.yourOrder}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto py-3">
          {state.lines.length === 0 ? (
            <p className="py-8 text-center text-fg-muted">{t.emptyCart}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {state.lines.map((l) => (
                <li key={l.menu_item_id} className="flex items-center gap-3 rounded-md border border-border bg-surface p-3">
                  {l.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.image_url} alt="" className="h-12 w-12 shrink-0 rounded-xs object-cover" />
                  ) : null}
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-medium text-fg">{pickLocalized(l.name, locale, 'fr') || '—'}</p>
                    <p className="text-xs text-fg-muted nums">{formatPrice(l.price * l.quantity, currency)}</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-xs border border-border p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() => dispatch({ type: 'DEC', menu_item_id: l.menu_item_id })}
                      aria-label="Decrease"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span aria-live="polite" className="min-w-5 text-center text-xs font-medium nums">{l.quantity}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() => dispatch({ type: 'INC', menu_item_id: l.menu_item_id })}
                      aria-label="Increase"
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => dispatch({ type: 'REMOVE', menu_item_id: l.menu_item_id })}
                    aria-label={t.remove}
                  >
                    <Trash2 className="h-3 w-3 text-fg-muted" />
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {state.lines.length > 0 && (
            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium text-fg">{t.specialRequest}</label>
              <Textarea
                value={state.note}
                onChange={(e) => dispatch({ type: 'SET_NOTE', note: e.target.value })}
                placeholder={t.specialRequestPlaceholder}
                rows={2}
              />
            </div>
          )}
        </div>

        {state.lines.length > 0 && (
          <div className="border-t border-border pt-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm text-fg-muted">{t.total}</span>
              <span className="text-lg font-semibold text-fg nums">{formatPrice(total, currency)}</span>
            </div>
            <Button onClick={submit} disabled={pending} size="lg" className="w-full">
              {pending ? t.placing : t.placeOrder}
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
