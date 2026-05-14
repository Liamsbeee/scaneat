'use client'

import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'
import { Smartphone, ChefHat, BarChart3 } from 'lucide-react'

const CDN = 'https://rgehwmaqzcghufkbzgia.supabase.co/storage/v1/object/public/menu-template-media'

// Tailwind JIT can't generate `bg-${tone}-subtle` from a template literal,
// so we map tones to their resolved class strings explicitly.
const TONE_CLASSES = {
  warning: 'bg-warning-subtle text-warning',
  info:    'bg-info-subtle text-info',
  accent:  'bg-accent-subtle text-accent',
  success: 'bg-success-subtle text-success',
} as const
type Tone = keyof typeof TONE_CLASSES

export function Showcase() {
  const t = useTranslations('landing.showcase')

  return (
    <section className="relative overflow-hidden border-b border-border bg-bg">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(201,80,28,0.08),transparent_60%)]" />

      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-accent">
            {t('kicker')}
          </p>
          <h2 className="font-display text-4xl font-medium leading-tight tracking-tight text-fg md:text-5xl">
            {t('title')}
          </h2>
          <p className="mt-3 text-fg-muted">{t('subtitle')}</p>
        </div>

        <div className="mt-16 grid gap-12 md:gap-16">
          {/* Customer menu mockup (full width, left-leaning) */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="grid items-center gap-10 [&>*]:min-w-0 md:grid-cols-[1fr_1.1fr]"
          >
            <div className="order-2 md:order-1">
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-subtle/40 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-accent">
                <Smartphone className="h-3 w-3" /> {t('caseAName')}
              </span>
              <h3 className="mt-4 font-display text-2xl font-medium text-fg sm:text-3xl md:text-4xl">
                {t('caseATitle')}
              </h3>
              <p className="mt-3 text-fg-muted">{t('caseABody')}</p>
              <ul className="mt-5 space-y-2 text-sm text-fg-muted">
                {['caseAPoint1', 'caseAPoint2', 'caseAPoint3'].map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    {t(k)}
                  </li>
                ))}
              </ul>
            </div>

            {/* Phone mockup */}
            <div className="relative order-1 mx-auto w-full max-w-[240px] md:order-2 md:max-w-[320px]">
              <div className="absolute -inset-8 -z-10 rounded-full bg-gradient-to-tr from-accent/20 via-amber-500/10 to-transparent blur-3xl" />
              <div className="relative aspect-[9/19] rounded-[2.75rem] border-[10px] border-fg/90 bg-fg/90 shadow-2xl">
                <div className="absolute inset-0 m-1 overflow-hidden rounded-[2.25rem] bg-bg">
                  <div className="flex h-full flex-col">
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-subtle text-xs font-bold text-accent">S</span>
                        <span className="font-display text-base font-medium text-fg">Sery</span>
                      </div>
                      <span className="rounded-full border border-border-strong px-2 py-0.5 text-[8px] font-medium uppercase tracking-wider text-fg-muted">Table 1</span>
                    </div>
                    <div className="space-y-3 overflow-hidden px-3 py-3">
                      <div className="overflow-hidden rounded-lg border border-border bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`${CDN}/salade-marocaine.png`} alt="" className="aspect-[4/3] w-full object-cover animate-ken-a will-change-transform" />
                        <div className="relative px-3 pb-3 pt-2">
                          <p className="text-xs font-medium text-fg">Marocaine</p>
                          <p className="mt-1 text-[10px] font-semibold text-fg">15 MAD</p>
                          <span className="absolute end-2 top-[-18px] flex h-9 w-9 items-center justify-center rounded-full bg-accent text-white shadow-md ring-2 ring-bg">
                            <span className="text-lg leading-none">+</span>
                          </span>
                        </div>
                      </div>
                      <div className="overflow-hidden rounded-lg border border-border bg-surface">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`${CDN}/tajine-poulet-citron.png`} alt="" className="aspect-[4/3] w-full object-cover animate-ken-b will-change-transform" />
                        <div className="relative px-3 pb-3 pt-2">
                          <p className="text-xs font-medium text-fg">Tajine poulet citron</p>
                          <p className="mt-1 text-[10px] font-semibold text-fg">30 MAD</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Kitchen display mockup (right-leaning) */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]"
          >
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success-subtle/40 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-success">
                <ChefHat className="h-3 w-3" /> {t('caseBName')}
              </span>
              <h3 className="mt-4 font-display text-2xl font-medium text-fg sm:text-3xl md:text-4xl">
                {t('caseBTitle')}
              </h3>
              <p className="mt-3 text-fg-muted">{t('caseBBody')}</p>
              <ul className="mt-5 space-y-2 text-sm text-fg-muted">
                {['caseBPoint1', 'caseBPoint2', 'caseBPoint3'].map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                    {t(k)}
                  </li>
                ))}
              </ul>
            </div>

            {/* Tablet mockup of the KDS kanban */}
            <div className="relative">
              <div className="absolute -inset-8 -z-10 rounded-full bg-gradient-to-bl from-success/15 via-teal/15 to-transparent blur-3xl" />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl ring-1 ring-white/5">
                <div className="border-b border-border bg-bg/40 px-4 py-2.5 text-xs font-medium text-fg-muted">
                  {t('caseBHeader')}
                </div>
                <div className="flex gap-2 overflow-x-auto p-3 [scrollbar-width:none] sm:grid sm:grid-cols-4 sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                  {([
                    { label: 'New',          tone: 'warning' as Tone, n: 2, sample: '#001' },
                    { label: 'Acknowledged', tone: 'info'    as Tone, n: 1, sample: '#002' },
                    { label: 'Preparing',    tone: 'accent'  as Tone, n: 3, sample: '#003' },
                    { label: 'Ready',        tone: 'success' as Tone, n: 1, sample: '#004' },
                  ]).map((col) => (
                    <div key={col.label} className="w-32 shrink-0 space-y-2 sm:w-auto">
                      <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-fg-muted">
                        <span>{col.label}</span>
                        <span className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${TONE_CLASSES[col.tone]}`}>
                          {col.n}
                        </span>
                      </div>
                      {Array.from({ length: col.n }).map((_, i) => (
                        <div key={i} className={`rounded-md border border-border bg-bg/60 p-2 text-[9px] ${i === 0 && col.tone === 'warning' ? 'animate-pulse-badge' : ''}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-fg">{col.sample}</span>
                            <span className="rounded-full bg-accent px-1 text-[7px] font-bold uppercase text-white">T1</span>
                          </div>
                          <div className="mt-1 h-1 w-3/4 rounded bg-fg/15" />
                          <div className="mt-0.5 h-1 w-1/2 rounded bg-fg/15" />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          {/* Dashboard analytics mockup (left-leaning) */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="grid items-center gap-10 [&>*]:min-w-0 md:grid-cols-[1fr_1.1fr]"
          >
            <div className="order-2 md:order-1">
              <span className="inline-flex items-center gap-2 rounded-full border border-teal/30 bg-teal-subtle/40 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-teal">
                <BarChart3 className="h-3 w-3" /> {t('caseCName')}
              </span>
              <h3 className="mt-4 font-display text-2xl font-medium text-fg sm:text-3xl md:text-4xl">
                {t('caseCTitle')}
              </h3>
              <p className="mt-3 text-fg-muted">{t('caseCBody')}</p>
              <ul className="mt-5 space-y-2 text-sm text-fg-muted">
                {['caseCPoint1', 'caseCPoint2', 'caseCPoint3'].map((k) => (
                  <li key={k} className="flex items-start gap-2">
                    <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                    {t(k)}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative order-1 md:order-2">
              <div className="absolute -inset-8 -z-10 rounded-full bg-gradient-to-tr from-teal/15 via-accent/10 to-transparent blur-3xl" />
              <div className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl ring-1 ring-white/5">
                <div className="border-b border-border bg-bg/40 px-4 py-2.5 text-xs font-medium text-fg-muted">
                  {t('caseCHeader')}
                </div>
                <div className="space-y-4 p-4">
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: t('caseCStat1'), value: '12,480 MAD', accent: true },
                      { label: t('caseCStat2'), value: '42' },
                      { label: t('caseCStat3'), value: '297 MAD' },
                    ].map((s) => (
                      <div key={s.label} className="rounded-lg border border-border bg-bg/40 p-3">
                        <p className="text-[9px] font-medium uppercase tracking-wider text-fg-muted">{s.label}</p>
                        <p className={`mt-1 text-base font-bold ${s.accent ? 'text-accent' : 'text-fg'}`}>{s.value}</p>
                      </div>
                    ))}
                  </div>
                  {/* Faux bar chart */}
                  <div className="rounded-lg border border-border bg-bg/40 p-3">
                    <p className="text-[9px] font-medium uppercase tracking-wider text-fg-muted">{t('caseCChart')}</p>
                    <div className="mt-3 flex h-20 items-end gap-1.5">
                      {[40, 60, 35, 75, 55, 85, 70, 95, 60, 80, 50, 65].map((h, i) => (
                        <div
                          key={i}
                          className="flex-1 rounded-t bg-gradient-to-t from-accent to-accent/40"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
