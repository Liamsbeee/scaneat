'use client'

import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'

export function SocialProof() {
  const t = useTranslations('landing.socialProof')

  return (
    <section className="border-b border-border bg-surface/40">
      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, margin: '-50px' }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-5xl px-5 py-10 text-center"
      >
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-fg-muted">
          {t('heading')}
        </p>
        <p className="mt-3 font-display text-xl text-fg-subtle">{t('cities')}</p>
      </motion.div>
    </section>
  )
}
