'use client'

import { pickLocalized } from '@/lib/menu-locale'
import { useMenuLocale } from './locale-context'
import { ItemCard } from './_item-card'

interface Item {
  id: string
  name: Record<string, string>
  description: Record<string, string>
  price: number
  image_url: string | null
  is_available: boolean
  display_order: number
}

interface Props {
  categories: Array<{ id: string; name: Record<string, string>; items: Item[] }>
  currency: string
}

export function CategorySections({ categories, currency }: Props) {
  const { locale } = useMenuLocale()
  const isArabic = locale === 'ar-MA'

  return (
    <main className="mx-auto max-w-md px-5 pt-2 pb-2">
      {categories.map((c, idx) => {
        const name = pickLocalized(c.name, locale, 'fr')
        return (
          <section
            key={c.id}
            id={`category-${c.id}`}
            className={`scroll-mt-36 ${idx === 0 ? 'mt-4' : 'mt-10'}`}
          >
            <div className="mb-4 flex items-center gap-3">
              <h2
                className={
                  isArabic
                    ? 'text-2xl font-medium text-fg'
                    : 'font-display text-2xl font-medium uppercase tracking-[0.18em] text-fg'
                }
              >
                {name}
              </h2>
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid gap-4">
              {c.items.map((item) => (
                <ItemCard key={item.id} item={item} currency={currency} />
              ))}
            </div>
          </section>
        )
      })}
    </main>
  )
}
