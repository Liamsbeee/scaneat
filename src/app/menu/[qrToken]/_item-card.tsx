'use client'

import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { pickLocalized } from '@/lib/menu-locale'
import { formatPrice, cn } from '@/lib/utils'
import { useMenuLocale } from './locale-context'
import { useCart } from './cart-context'
import { useFlyToCart } from './_fly-to-cart'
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

const KEN_BURNS_VARIANTS = ['animate-ken-a', 'animate-ken-b', 'animate-ken-c'] as const

/** Hash the item id into a stable Ken Burns variant so the same item always
 *  gets the same motion, but visible cards have varied phases — no synced
 *  "all photos breathing together" look. */
function pickKenBurns(id: string): string {
  let sum = 0
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i)
  return KEN_BURNS_VARIANTS[sum % KEN_BURNS_VARIANTS.length]
}

export function ItemCard({ item, currency }: Props) {
  const { locale, t } = useMenuLocale()
  const { state, dispatch } = useCart()
  const fly = useFlyToCart()
  const photoRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  const name = pickLocalized(item.name, locale, 'fr')
  const description = pickLocalized(item.description, locale, 'fr')
  const cartLine = state.lines.find((l) => l.menu_item_id === item.id)
  const inCart = cartLine?.quantity ?? 0
  const kenBurns = pickKenBurns(item.id)

  function quickAdd(e: React.MouseEvent) {
    e.stopPropagation()
    // Fly a ghost of the photo into the cart bar before mutating state.
    if (item.image_url && photoRef.current && fly) {
      fly.launch(photoRef.current.getBoundingClientRect(), item.image_url)
    }
    dispatch({
      type: 'ADD',
      line: {
        menu_item_id: item.id,
        name: item.name,
        price: item.price,
        image_url: item.image_url,
      },
    })
  }

  return (
    <>
      <motion.article
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className={cn(
          'group relative overflow-hidden rounded-lg border border-border bg-surface shadow-xs transition-shadow',
          item.is_available ? 'hover:shadow-sm' : 'opacity-60',
        )}
      >
        <button
          type="button"
          onClick={() => item.is_available && setOpen(true)}
          disabled={!item.is_available}
          className="block w-full text-start"
          aria-label={name || ''}
        >
          {item.image_url ? (
            <div ref={photoRef} className="relative aspect-[4/3] w-full overflow-hidden bg-bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.image_url}
                alt=""
                loading="lazy"
                decoding="async"
                className={cn(
                  'h-full w-full object-cover will-change-transform motion-reduce:!animate-none',
                  kenBurns,
                )}
              />
              {!item.is_available && (
                <span className="absolute end-3 top-3 rounded-full bg-fg/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white">
                  {t.unavailable}
                </span>
              )}
            </div>
          ) : null}

          <div className="flex items-start justify-between gap-3 px-4 pb-4 pt-3.5">
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-medium text-fg">{name || '—'}</h3>
              {description && (
                <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-fg-muted">
                  {description}
                </p>
              )}
              <p className="mt-2.5 text-sm font-semibold text-fg nums">
                {formatPrice(item.price, currency)}
              </p>
            </div>
          </div>
        </button>

        {item.is_available && (
          <motion.button
            type="button"
            onClick={quickAdd}
            whileTap={{ scale: 0.88 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute z-10 flex items-center justify-center rounded-full shadow-md ring-2 ring-bg transition-colors',
              item.image_url
                ? 'end-3 top-[calc(75%-22px)] sm:top-[calc(75%-22px)]'
                : 'end-3 bottom-3',
              inCart > 0
                ? 'h-11 min-w-11 bg-accent px-3 text-white'
                : 'h-11 w-11 bg-accent text-white hover:bg-accent-hover',
            )}
            aria-label={inCart > 0 ? `${inCart} in cart, add more` : t.addToCart}
          >
            {inCart > 0 ? (
              <span className="flex items-center gap-1.5 text-sm font-semibold nums">
                {inCart}
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
            ) : (
              <Plus className="h-5 w-5" strokeWidth={2.5} />
            )}
          </motion.button>
        )}
      </motion.article>

      {item.is_available && (
        <ItemSheet item={item} currency={currency} open={open} onOpenChange={setOpen} />
      )}
    </>
  )
}
