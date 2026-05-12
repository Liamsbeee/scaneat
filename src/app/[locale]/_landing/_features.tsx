'use client'

import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'
import { Languages, Sparkles, ChefHat, BellRing, BarChart3, Palette } from 'lucide-react'

const FEATURES = [
  { icon: Languages, titleKey: 'f1Title', bodyKey: 'f1Body' },
  { icon: Sparkles,  titleKey: 'f2Title', bodyKey: 'f2Body' },
  { icon: ChefHat,   titleKey: 'f3Title', bodyKey: 'f3Body' },
  { icon: BellRing,  titleKey: 'f4Title', bodyKey: 'f4Body' },
  { icon: BarChart3, titleKey: 'f5Title', bodyKey: 'f5Body' },
  { icon: Palette,   titleKey: 'f6Title', bodyKey: 'f6Body' },
] as const

export function Features() {
  const t = useTranslations('landing.features')

  return (
    <section className="border-b border-border bg-surface/40">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-4xl font-medium tracking-tight text-fg md:text-5xl">
            {t('title')}
          </h2>
          <p className="mt-3 text-fg-muted">{t('subtitle')}</p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon
            return (
              <motion.div
                key={feature.titleKey}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: (idx % 3) * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl border border-border bg-bg p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </div>
                <h3 className="mt-4 text-base font-semibold text-fg">{t(feature.titleKey)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{t(feature.bodyKey)}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
