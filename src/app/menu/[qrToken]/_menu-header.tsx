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
import { Button } from '@/components/ui/button'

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

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-8 w-8 shrink-0 rounded-sm object-cover" />
          ) : null}
          <p className="truncate text-base font-semibold text-fg">{restaurantName}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="rounded-xs bg-accent-subtle px-2 py-1 text-xs font-medium text-accent nums">
            {t.table} {tableNumber}{tableLabel ? ` · ${tableLabel}` : ''}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label={t.switchLocale}>
                <Globe className="h-4 w-4" />
              </Button>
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
