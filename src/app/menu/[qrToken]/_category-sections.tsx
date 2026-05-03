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

  return (
    <main className="mx-auto max-w-2xl px-4 py-4">
      {categories.map((c) => (
        <section key={c.id} id={`category-${c.id}`} className="mb-8 last:mb-0 scroll-mt-32">
          <h2 className="mb-3 text-xl font-semibold tracking-tight text-fg">
            {pickLocalized(c.name, locale, 'fr')}
          </h2>
          <div className="flex flex-col gap-2">
            {c.items.map((item) => (
              <ItemCard key={item.id} item={item} currency={currency} />
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}
