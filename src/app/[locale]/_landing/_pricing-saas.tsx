'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SAAS_PLANS } from '@/lib/landing-content'

interface Props {
  locale: string
}

export function PricingSaas({ locale }: Props) {
  const t = useTranslations('landing.pricingSaas')
  const tFeat = useTranslations('landing.feat')

  return (
    <section id="pricing" className="border-b border-border bg-bg">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-4xl font-medium tracking-tight text-fg md:text-5xl">
            {t('title')}
          </h2>
          <p className="mt-3 text-fg-muted">{t('subtitle')}</p>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {SAAS_PLANS.map((plan, idx) => {
            const isHighlight = plan.highlight
            const name = t(`${plan.tier}Name`)
            const tagline = t(`${plan.tier}Tagline`)

            return (
              <motion.div
                key={plan.tier}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className={`relative flex flex-col rounded-2xl border bg-surface p-7 ${
                  isHighlight
                    ? 'border-accent shadow-lg ring-2 ring-accent/20 md:-translate-y-2'
                    : 'border-border'
                }`}
              >
                {isHighlight && (
                  <span className="absolute -top-3 start-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white rtl:translate-x-1/2">
                    {t('popular')}
                  </span>
                )}

                <div>
                  <h3 className="font-display text-2xl font-medium text-fg">{name}</h3>
                  <p className="mt-1 text-sm text-fg-muted">{tagline}</p>
                </div>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="font-display text-5xl font-medium text-fg">
                    {plan.priceMonthly}
                  </span>
                  <span className="text-sm text-fg-muted">MAD</span>
                  <span className="text-sm text-fg-muted">{t('perMonth')}</span>
                </div>

                <ul className="mt-6 space-y-3 border-t border-border pt-6">
                  {plan.features.map((featKey) => (
                    <li key={featKey} className="flex items-start gap-2.5 text-sm">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${isHighlight ? 'text-accent' : 'text-success'}`}
                        strokeWidth={3}
                      />
                      <span className="text-fg">{tFeat(featKey.replace(/^feat\./, ''))}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7 flex flex-1 items-end">
                  <Button asChild variant={isHighlight ? 'primary' : 'secondary'} className="w-full">
                    <Link href={`/${locale}/sign-up`}>{t('ctaTry')}</Link>
                  </Button>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
