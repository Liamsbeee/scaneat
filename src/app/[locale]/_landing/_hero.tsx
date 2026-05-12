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

const CDN = 'https://rgehwmaqzcghufkbzgia.supabase.co/storage/v1/object/public/menu-template-media'
const HERO_PHOTOS = [
  { src: `${CDN}/tajine-poulet-citron.png`, ken: 'animate-ken-a' },
  { src: `${CDN}/harira.png`,                ken: 'animate-ken-b' },
  { src: `${CDN}/pizza-margarita.png`,       ken: 'animate-ken-c' },
] as const

export function Hero({ locale }: Props) {
  const t = useTranslations('landing.hero')
  const wa = buildWhatsAppHref(t('subtitle').slice(0, 60))

  return (
    <section className="relative overflow-hidden border-b border-border bg-bg">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-[1.1fr_1fr] md:gap-10 md:py-24">
        {/* Copy */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-accent">
            {t('kicker')}
          </p>
          <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-medium leading-[1.05] tracking-tight text-fg">
            {t('title')}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-fg-muted md:text-lg">
            {t('subtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href={`/${locale}/sign-up`}>
                {t('ctaStart')}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </Button>
            {wa ? (
              <Button asChild variant="secondary" size="lg">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  {t('ctaWhatsapp')}
                </a>
              </Button>
            ) : null}
          </div>
        </motion.div>

        {/* Photo collage */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-3"
        >
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_PHOTOS[0].src}
              alt=""
              loading="eager"
              fetchPriority="high"
              className={`h-full w-full object-cover will-change-transform ${HERO_PHOTOS[0].ken}`}
            />
          </div>
          <div className="flex flex-col gap-3">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_PHOTOS[1].src}
                alt=""
                loading="eager"
                className={`h-full w-full object-cover will-change-transform ${HERO_PHOTOS[1].ken}`}
              />
            </div>
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_PHOTOS[2].src}
                alt=""
                loading="eager"
                className={`h-full w-full object-cover will-change-transform ${HERO_PHOTOS[2].ken}`}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
