'use client'

import { pickLocalized } from '@/lib/menu-locale'
import { useMenuLocale } from './locale-context'

interface Props {
  categories: Array<{ id: string; name: Record<string, string> }>
}

export function CategoryTabs({ categories }: Props) {
  const { locale } = useMenuLocale()

  if (categories.length <= 1) return null

  function scrollTo(id: string) {
    const el = document.getElementById(`category-${id}`)
    if (el) {
      const headerOffset = 110
      const top = el.getBoundingClientRect().top + window.scrollY - headerOffset
      window.scrollTo({ top, behavior: 'smooth' })
    }
  }

  return (
    <nav className="sticky top-[57px] z-20 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto max-w-2xl">
        <div className="flex gap-1 overflow-x-auto px-2 py-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => scrollTo(c.id)}
              className="shrink-0 rounded-xs px-3 py-1.5 text-sm font-medium text-fg-muted transition-colors hover:bg-fg/5 hover:text-fg"
            >
              {pickLocalized(c.name, locale, 'fr')}
            </button>
          ))}
        </div>
      </div>
    </nav>
  )
}
