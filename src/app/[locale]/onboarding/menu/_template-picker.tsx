'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { TemplateCategory } from '@/lib/menu-templates/morocco'
import { bulkInsertFromTemplate } from './actions'

interface Props {
  locale: string
  restaurantLocale: string
  template: TemplateCategory[]
  /** Where to land after a successful (or skipped) import. Defaults to /[locale]/dashboard. */
  redirectTo?: string
  /** Label for the secondary "back/skip" link. */
  cancelLabel?: { fr: string; 'ar-MA': string }
}

function pickName(name: { fr: string; 'ar-MA': string }, prefer: string) {
  if (prefer === 'ar-MA') return name['ar-MA']
  return name.fr
}

export function TemplatePicker({
  locale,
  restaurantLocale,
  template,
  redirectTo,
  cancelLabel,
}: Props) {
  const router = useRouter()
  const [activeKey, setActiveKey] = useState(template[0]?.key ?? '')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [pending, startTransition] = useTransition()
  const target = redirectTo ?? `/${locale}/dashboard`

  const activeCategory = template.find(c => c.key === activeKey) ?? template[0]
  const total = selected.size

  function toggle(slug: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(slug)) next.delete(slug)
      else next.add(slug)
      return next
    })
  }

  function selectAllInCategory() {
    if (!activeCategory) return
    setSelected(prev => {
      const next = new Set(prev)
      for (const item of activeCategory.items) next.add(item.slug)
      return next
    })
  }

  function submit() {
    if (total === 0) {
      router.push(target)
      return
    }
    startTransition(async () => {
      const result = await bulkInsertFromTemplate(Array.from(selected))
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(`${total} item${total !== 1 ? 's' : ''} added to your menu`)
      router.push(target)
      router.refresh()
    })
  }

  const isRTL = restaurantLocale === 'ar-MA'

  return (
    <div className="flex min-h-screen flex-col bg-bg" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="border-b border-border bg-surface px-4 py-4">
        <div className="mx-auto max-w-5xl">
          {redirectTo == null && (
            <p className="text-xs font-medium text-fg-muted">Step 2 of 2</p>
          )}
          <h1 className="mt-1 text-xl font-semibold text-fg">
            {isRTL ? 'اختر أطباق قائمتك' : 'Choisissez vos plats'}
          </h1>
          <p className="mt-1 text-sm text-fg-muted">
            {isRTL
              ? 'اختر الأطباق المغربية التي تقدمها. يمكنك تعديلها لاحقًا.'
              : 'Sélectionnez les plats que vous servez. Vous pourrez les modifier plus tard.'}
          </p>
        </div>
      </div>

      {/* Category tabs */}
      <div className="sticky top-0 z-10 border-b border-border bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 py-2">
          {template.map(cat => {
            const count = cat.items.filter(i => selected.has(i.slug)).length
            const isActive = cat.key === activeKey
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveKey(cat.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xs px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent text-white'
                    : 'bg-surface text-fg-muted hover:bg-surface-hover hover:text-fg'
                }`}
              >
                {pickName(cat.name, restaurantLocale)}
                {count > 0 && (
                  <span className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    isActive ? 'bg-white text-accent' : 'bg-accent text-white'
                  }`}>
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Items grid */}
      <div className="flex-1 overflow-y-auto pb-24">
        <div className="mx-auto max-w-5xl px-4 py-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">
              {pickName(activeCategory.name, restaurantLocale)}
              <span className="ms-2 text-xs font-normal text-fg-muted">
                {activeCategory.items.length} {isRTL ? 'طبق' : 'plats'}
              </span>
            </h2>
            <Button variant="ghost" size="sm" onClick={selectAllInCategory}>
              {isRTL ? 'اختر الكل' : 'Tout sélectionner'}
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeCategory.items.map(item => {
              const isSelected = selected.has(item.slug)
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => toggle(item.slug)}
                  className={`group relative overflow-hidden rounded-xs border-2 bg-surface text-start transition-all ${
                    isSelected
                      ? 'border-accent shadow-sm'
                      : 'border-border hover:border-border-strong'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url}
                    alt=""
                    className="h-32 w-full object-cover"
                    loading="lazy"
                  />
                  {isSelected && (
                    <div className="absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white shadow-sm">
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </div>
                  )}
                  <div className="p-3">
                    <p className="text-sm font-medium text-fg">
                      {pickName(item.name, restaurantLocale)}
                    </p>
                    {item.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-fg-muted">
                        {pickName(item.description, restaurantLocale)}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-semibold text-accent nums">
                      {item.suggested_price_mad} MAD
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Sticky footer */}
      <div className="sticky bottom-0 border-t border-border bg-surface px-4 py-3 shadow-lg">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <Link
            href={target}
            className="text-sm font-medium text-fg-muted hover:text-fg"
          >
            {cancelLabel
              ? (isRTL ? cancelLabel['ar-MA'] : cancelLabel.fr)
              : (isRTL ? 'تخطي الآن' : 'Passer')}
          </Link>
          <Button
            onClick={submit}
            disabled={pending}
            className="min-w-[10rem]"
          >
            {pending
              ? '…'
              : total === 0
                ? (isRTL ? 'متابعة' : 'Continuer')
                : (isRTL
                    ? `إضافة ${total} ${total !== 1 ? 'أطباق' : 'طبق'}`
                    : `Ajouter ${total} plat${total !== 1 ? 's' : ''}`)}
          </Button>
        </div>
      </div>
    </div>
  )
}
