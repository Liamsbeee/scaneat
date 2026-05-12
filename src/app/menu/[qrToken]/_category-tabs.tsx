'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { pickLocalized } from '@/lib/menu-locale'
import { useMenuLocale } from './locale-context'

interface Props {
  categories: Array<{ id: string; name: Record<string, string> }>
}

export function CategoryTabs({ categories }: Props) {
  const { locale } = useMenuLocale()
  const [activeId, setActiveId] = useState<string>(categories[0]?.id ?? '')
  const navRef = useRef<HTMLDivElement>(null)
  const manualScrollUntil = useRef(0)

  // Track active category by intersection. Center of viewport rule:
  // the first section that has its top above 35% of viewport is "active".
  useEffect(() => {
    if (categories.length <= 1) return

    const sections = categories
      .map((c) => document.getElementById(`category-${c.id}`))
      .filter((el): el is HTMLElement => el !== null)
    if (sections.length === 0) return

    const observer = new IntersectionObserver(
      () => {
        if (Date.now() < manualScrollUntil.current) return
        const viewportPivot = window.innerHeight * 0.35
        let current = sections[0]?.id ?? ''
        for (const sec of sections) {
          const top = sec.getBoundingClientRect().top
          if (top <= viewportPivot) current = sec.id
        }
        const next = current.replace(/^category-/, '')
        setActiveId((prev) => (prev !== next ? next : prev))
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0, 0.25, 0.5, 1] },
    )

    sections.forEach((sec) => observer.observe(sec))
    return () => observer.disconnect()
  }, [categories])

  // Auto-scroll the tab nav so the active pill stays visible.
  useEffect(() => {
    if (!navRef.current) return
    const activeBtn = navRef.current.querySelector<HTMLElement>(`[data-cat="${activeId}"]`)
    if (!activeBtn) return
    activeBtn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [activeId])

  if (categories.length <= 1) return null

  function scrollTo(id: string) {
    const el = document.getElementById(`category-${id}`)
    if (!el) return
    manualScrollUntil.current = Date.now() + 600
    setActiveId(id)
    const headerOffset = 120
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset
    window.scrollTo({ top, behavior: 'smooth' })
  }

  return (
    <nav className="sticky top-[65px] z-20 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="mx-auto max-w-md">
        <div
          ref={navRef}
          className="flex gap-1.5 overflow-x-auto px-3 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {categories.map((c) => {
            const isActive = c.id === activeId
            return (
              <button
                key={c.id}
                type="button"
                data-cat={c.id}
                onClick={() => scrollTo(c.id)}
                className="relative shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors"
              >
                {isActive && (
                  <motion.span
                    layoutId="active-cat-pill"
                    className="absolute inset-0 rounded-full bg-accent"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <span className={`relative z-10 ${isActive ? 'text-white' : 'text-fg-muted'}`}>
                  {pickLocalized(c.name, locale, 'fr')}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
