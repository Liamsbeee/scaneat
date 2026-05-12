'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'
import { ArrowRight, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buildWhatsAppHref } from '@/lib/landing-content'

interface Props {
  locale: string
}

export function CtaFinal({ locale }: Props) {
  const t = useTranslations('landing.ctaFinal')
  const tHero = useTranslations('landing.hero')
  const wa = buildWhatsAppHref(tHero('subtitle').slice(0, 60))

  return (
    <section className="border-b border-border bg-accent-subtle">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-3xl px-5 py-20 text-center md:py-24"
      >
        <h2 className="font-display text-4xl font-medium tracking-tight text-fg md:text-5xl">
          {t('title')}
        </h2>
        <p className="mt-4 text-lg text-fg-muted">{t('subtitle')}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href={`/${locale}/sign-up`}>
              {tHero('ctaStart')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Link>
          </Button>
          {wa ? (
            <Button asChild variant="secondary" size="lg">
              <a href={wa} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" />
                {tHero('ctaWhatsapp')}
              </a>
            </Button>
          ) : null}
        </div>

        <p className="mt-5 text-xs font-medium uppercase tracking-[0.14em] text-fg-muted">
          {t('reassurance')}
        </p>
      </motion.div>
    </section>
  )
}
