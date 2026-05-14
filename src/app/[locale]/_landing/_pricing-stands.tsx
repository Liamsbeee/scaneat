'use client'

import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'
import { Check, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { STAND_PACKS, buildWhatsAppHref } from '@/lib/landing-content'

export function PricingStands() {
  const t = useTranslations('landing.pricingStands')

  return (
    <section className="border-b border-border bg-surface/40">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-4xl font-medium tracking-tight text-fg md:text-5xl">
            {t('title')}
          </h2>
          <p className="mt-3 text-fg-muted">{t('subtitle')}</p>
        </div>

        <div className="mx-auto mt-14 grid max-w-3xl gap-5 md:grid-cols-2">
          {STAND_PACKS.map((pack, idx) => {
            const name = t(`${pack.tier}Name`)
            const material = t(`${pack.tier}Material`)
            const description = t(`${pack.tier}Description`)
            const isHighlight = pack.highlight
            const wa = buildWhatsAppHref(`${t('ctaOrder')} — ${name} × 10`)

            return (
              <motion.div
                key={pack.tier}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className={`relative flex flex-col rounded-2xl border bg-bg p-7 ${
                  isHighlight ? 'border-accent shadow-lg ring-2 ring-accent/15' : 'border-border'
                }`}
              >
                {isHighlight && (
                  <span className="absolute -top-3 start-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white rtl:translate-x-1/2">
                    {t('popular')}
                  </span>
                )}

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                  <Package className="h-5 w-5" strokeWidth={1.7} />
                </div>

                <div className="mt-4">
                  <h3 className="font-display text-2xl font-medium text-fg">{name}</h3>
                  <p className="mt-1 text-xs font-medium uppercase tracking-wider text-fg-muted">
                    {material}
                  </p>
                </div>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-medium text-fg">
                    {pack.priceFor10.toLocaleString('fr-FR')}
                  </span>
                  <span className="text-sm text-fg-muted">MAD</span>
                </div>
                <p className="text-xs text-fg-muted">{t('forTen')}</p>
                <p className="mt-1 text-xs text-fg-subtle">{t('perStand', { n: pack.pricePerStand })}</p>

                <p className="mt-5 text-sm leading-relaxed text-fg-muted">{description}</p>

                <div className="mt-6 border-t border-border pt-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">
                    {t('includes')}
                  </p>
                  <ul className="mt-3 space-y-2 text-sm">
                    {['point1', 'point2', 'point3'].map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <Check
                          className={`mt-0.5 h-4 w-4 shrink-0 ${isHighlight ? 'text-accent' : 'text-success'}`}
                          strokeWidth={3}
                        />
                        <span className="text-fg">{t(p)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 flex flex-1 items-end">
                  {wa ? (
                    <Button asChild variant={isHighlight ? 'primary' : 'secondary'} className="w-full">
                      <a href={wa} target="_blank" rel="noopener noreferrer">
                        {t('ctaOrder')}
                      </a>
                    </Button>
                  ) : (
                    <Button variant="secondary" className="w-full" disabled>
                      {t('ctaOrder')}
                    </Button>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
