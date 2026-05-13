'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { MessageCircle, Mail } from 'lucide-react'
import { buildWhatsAppHref } from '@/lib/landing-content'
import { LocaleSwitcher } from '@/components/shared/locale-switcher'

interface Props {
  locale: string
}

export function Footer({ locale }: Props) {
  const t = useTranslations('landing.footer')
  const tHero = useTranslations('landing.hero')
  const wa = buildWhatsAppHref(tHero('subtitle').slice(0, 60))

  return (
    <footer className="bg-bg">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <Link href={`/${locale}`} className="text-lg font-semibold text-fg">
              Scan<span className="text-accent">Eat</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-fg-muted">{t('tagline')}</p>
            <div className="mt-4">
              <LocaleSwitcher />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-fg-muted">
              {t('columnProduct')}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <a href="#pricing" className="text-fg transition-colors hover:text-accent">
                  {t('linkPricing')}
                </a>
              </li>
              <li>
                <a href="#faq" className="text-fg transition-colors hover:text-accent">
                  {t('linkFaq')}
                </a>
              </li>
              <li>
                <Link href={`/${locale}/sign-in`} className="text-fg transition-colors hover:text-accent">
                  {t('linkSignIn')}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/sign-up`} className="text-fg transition-colors hover:text-accent">
                  {t('linkSignUp')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-fg-muted">
              {t('columnContact')}
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {wa && (
                <li>
                  <a
                    href={wa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-fg transition-colors hover:text-accent"
                  >
                    <MessageCircle className="h-4 w-4" /> WhatsApp
                  </a>
                </li>
              )}
              <li>
                <a
                  href="mailto:hello@scaneat.ma"
                  className="inline-flex items-center gap-2 text-fg transition-colors hover:text-accent"
                >
                  <Mail className="h-4 w-4" /> hello@scaneat.ma
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-xs text-fg-subtle">
          {t('copyright')}
        </div>
      </div>
    </footer>
  )
}
