'use client'

import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'
import { QrCode, Languages, ChefHat } from 'lucide-react'

const STEPS = [
  { icon: QrCode,    titleKey: 'step1Title', bodyKey: 'step1Body' },
  { icon: Languages, titleKey: 'step2Title', bodyKey: 'step2Body' },
  { icon: ChefHat,   titleKey: 'step3Title', bodyKey: 'step3Body' },
] as const

export function HowItWorks() {
  const t = useTranslations('landing.howItWorks')

  return (
    <section id="how" className="border-b border-border bg-bg">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-4xl font-medium tracking-tight text-fg md:text-5xl">
            {t('title')}
          </h2>
          <p className="mt-3 text-fg-muted">{t('subtitle')}</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, idx) => {
            const Icon = step.icon
            return (
              <motion.div
                key={step.titleKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: idx * 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="relative rounded-2xl border border-border bg-surface p-7"
              >
                <span className="absolute end-5 top-5 font-display text-5xl font-medium text-accent/15">
                  0{idx + 1}
                </span>
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-subtle text-accent">
                  <Icon className="h-6 w-6" strokeWidth={1.7} />
                </div>
                <h3 className="mt-5 text-lg font-semibold text-fg">{t(step.titleKey)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">{t(step.bodyKey)}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
