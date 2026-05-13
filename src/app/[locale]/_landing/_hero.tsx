'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { motion, useScroll, useTransform } from 'motion/react'
import { useRef } from 'react'
import { ArrowRight, MessageCircle, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buildWhatsAppHref } from '@/lib/landing-content'
import { Glow } from './_glow'

interface Props {
  locale: string
}

const CDN = 'https://rgehwmaqzcghufkbzgia.supabase.co/storage/v1/object/public/menu-template-media'
const HERO_PHOTOS = [
  { src: `${CDN}/tajine-poulet-citron.png`, ken: 'animate-ken-a', delay: 0 },
  { src: `${CDN}/harira.png`,                ken: 'animate-ken-b', delay: 0.08 },
  { src: `${CDN}/pizza-margarita.png`,       ken: 'animate-ken-c', delay: 0.16 },
] as const

export function Hero({ locale }: Props) {
  const t = useTranslations('landing.hero')
  const wa = buildWhatsAppHref(t('subtitle').slice(0, 60))

  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })
  // Subtle scroll-driven movement on the photo cluster — translates and tilts
  // as the user scrolls past, gives the hero "depth" without parallax tricks.
  const photoY        = useTransform(scrollYProgress, [0, 1], [0, -60])
  const photoTilt     = useTransform(scrollYProgress, [0, 1], [0, -4])
  const heroOpacity   = useTransform(scrollYProgress, [0, 0.8], [1, 0.4])

  // Split the headline so we can color the last word distinctly. The
  // translation must be of the form "Lead lead. {accent}." — we take
  // everything before the LAST space as the lead, and the last word as
  // the accent. Works for all 3 locales because each ends with one word.
  const titleRaw = t('title')
  const lastSpace = titleRaw.lastIndexOf(' ')
  const lead = lastSpace > 0 ? titleRaw.slice(0, lastSpace) : titleRaw
  const accent = lastSpace > 0 ? titleRaw.slice(lastSpace + 1) : ''

  return (
    <section ref={sectionRef} className="relative overflow-hidden border-b border-border bg-bg">
      <Glow variant="warm" />

      <motion.div
        style={{ opacity: heroOpacity }}
        className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-[1.1fr_1fr] md:gap-12 md:py-28"
      >
        {/* Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-subtle/60 px-3 py-1 text-xs font-medium uppercase tracking-[0.16em] text-accent backdrop-blur">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent animate-pulse-badge" />
            {t('kicker')}
          </p>

          <h1 className="font-display text-[clamp(2.75rem,7vw,5.5rem)] font-medium leading-[0.98] tracking-tight text-fg">
            {lead}{accent && ' '}
            {accent && (
              <span className="bg-gradient-to-br from-accent via-accent to-amber-500 bg-clip-text text-transparent">
                {accent}
              </span>
            )}
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-fg-muted md:text-lg">
            {t('subtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="group shadow-lg shadow-accent/20">
              <Link href={`/${locale}/sign-up`}>
                {t('ctaStart')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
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

          {/* Reassurance tags */}
          <ul className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-fg-muted">
            <li className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-accent" strokeWidth={3} />
              <span>{t('ctaStart')}</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-accent" strokeWidth={3} />
              <span>FR · العربية · EN</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-accent" strokeWidth={3} />
              <span>WhatsApp</span>
            </li>
          </ul>
        </motion.div>

        {/* Photo collage with scroll-driven tilt */}
        <motion.div
          style={{ y: photoY, rotate: photoTilt }}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
          className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-3"
        >
          {/* Glow halo behind the photo cluster */}
          <div
            aria-hidden
            className="absolute -inset-10 -z-10 rounded-full opacity-60 blur-3xl"
            style={{ background: 'radial-gradient(ellipse at center, rgba(201,80,28,0.25), transparent 70%)' }}
          />
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: HERO_PHOTOS[0].delay, ease: [0.16, 1, 0.3, 1] }}
            className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl ring-1 ring-white/5"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_PHOTOS[0].src}
              alt=""
              loading="eager"
              fetchPriority="high"
              className={`h-full w-full object-cover will-change-transform ${HERO_PHOTOS[0].ken}`}
            />
          </motion.div>
          <div className="flex flex-col gap-3">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: HERO_PHOTOS[1].delay, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl ring-1 ring-white/5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_PHOTOS[1].src}
                alt=""
                loading="eager"
                className={`h-full w-full object-cover will-change-transform ${HERO_PHOTOS[1].ken}`}
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: HERO_PHOTOS[2].delay, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl ring-1 ring-white/5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={HERO_PHOTOS[2].src}
                alt=""
                loading="eager"
                className={`h-full w-full object-cover will-change-transform ${HERO_PHOTOS[2].ken}`}
              />
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  )
}
