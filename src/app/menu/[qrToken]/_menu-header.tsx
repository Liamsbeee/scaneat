'use client'

import { Globe } from 'lucide-react'
import { useMenuLocale } from './locale-context'
import { PUBLIC_LOCALES, type LocaleCode } from '@/lib/menu-locale'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const LABELS: Record<LocaleCode, string> = {
  'ar-MA': 'العربية',
  fr: 'Français',
  en: 'English',
}

interface Props {
  restaurantName: string
  logoUrl: string | null
  tableNumber: number
  tableLabel: string | null
}

export function MenuHeader({ restaurantName, logoUrl, tableNumber, tableLabel }: Props) {
  const { locale, setLocale, t } = useMenuLocale()
  const isArabic = locale === 'ar-MA'

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt=""
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-border-strong"
            />
          ) : null}
          <p
            className={`truncate font-medium text-fg ${
              isArabic ? 'text-xl' : 'font-display text-2xl tracking-tight'
            }`}
          >
            {restaurantName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-full border border-border-strong px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-fg-muted nums">
            {t.table} {tableNumber}{tableLabel ? ` · ${tableLabel}` : ''}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t.switchLocale}
                className="flex h-8 w-8 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-fg/5 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                <Globe className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {PUBLIC_LOCALES.map((l) => (
                <DropdownMenuItem
                  key={l}
                  onClick={() => setLocale(l)}
                  className={l === locale ? 'bg-accent-subtle text-accent' : ''}
                  dir={l === 'ar-MA' ? 'rtl' : 'ltr'}
                >
                  {LABELS[l]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
