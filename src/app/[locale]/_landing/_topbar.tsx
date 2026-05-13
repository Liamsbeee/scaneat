'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { Menu as MenuIcon } from 'lucide-react'
import { LocaleSwitcher } from '@/components/shared/locale-switcher'

interface Props {
  locale: string
}

export function Topbar({ locale }: Props) {
  const t = useTranslations('landing.topbar')

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Link href={`/${locale}`} className="text-lg font-semibold text-fg">
          Scan<span className="text-accent">Eat</span>
        </Link>

        <nav className="hidden items-center gap-7 md:flex">
          <a href="#how" className="text-sm font-medium text-fg-muted transition-colors hover:text-fg">
            {t('navHow')}
          </a>
          <a href="#pricing" className="text-sm font-medium text-fg-muted transition-colors hover:text-fg">
            {t('navPricing')}
          </a>
          <a href="#faq" className="text-sm font-medium text-fg-muted transition-colors hover:text-fg">
            {t('navFaq')}
          </a>
        </nav>

        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <Link
            href={`/${locale}/sign-in`}
            className="hidden rounded-md px-3 py-1.5 text-sm font-medium text-fg-muted transition-colors hover:text-fg md:inline-block"
          >
            {t('signIn')}
          </Link>
          <a
            href="#pricing"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-fg px-3 py-2 text-sm font-medium text-bg transition-opacity hover:opacity-90 md:hidden"
            aria-label={t('navPricing')}
          >
            <MenuIcon className="h-4 w-4" />
          </a>
        </div>
      </div>
    </header>
  )
}
