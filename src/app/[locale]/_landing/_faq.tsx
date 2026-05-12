'use client'

import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'
import { Plus } from 'lucide-react'

const QUESTIONS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'] as const

export function Faq() {
  const t = useTranslations('landing.faq')

  return (
    <section id="faq" className="border-b border-border bg-bg">
      <div className="mx-auto max-w-3xl px-5 py-20 md:py-24">
        <div className="text-center">
          <h2 className="font-display text-4xl font-medium tracking-tight text-fg md:text-5xl">
            {t('title')}
          </h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface"
        >
          {QUESTIONS.map((key) => (
            <details key={key} className="group">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-start text-sm font-medium text-fg transition-colors hover:bg-bg/50 [&::-webkit-details-marker]:hidden">
                <span>{t(key)}</span>
                <Plus className="h-4 w-4 shrink-0 text-fg-muted transition-transform group-open:rotate-45" />
              </summary>
              <div className="px-5 pb-5 text-sm leading-relaxed text-fg-muted">
                {t(key.replace('q', 'a'))}
              </div>
            </details>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
