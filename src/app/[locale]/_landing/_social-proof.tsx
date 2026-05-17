import { useTranslations } from 'next-intl'

export function SocialProof() {
  const t = useTranslations('landing.socialProof')

  return (
    <section className="border-b border-border bg-surface/40">
      <div className="mx-auto max-w-5xl px-5 py-10 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-fg-muted">
          {t('heading')}
        </p>
        <p className="mt-3 font-display text-xl text-fg-subtle">{t('cities')}</p>
      </div>
    </section>
  )
}
