'use client'

import { useTranslations } from 'next-intl'
import { motion } from 'motion/react'

const CDN = 'https://rgehwmaqzcghufkbzgia.supabase.co/storage/v1/object/public/menu-template-media'

export function Preview() {
  const t = useTranslations('landing.preview')

  return (
    <section className="relative overflow-hidden border-b border-border bg-bg">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-4xl font-medium tracking-tight text-fg md:text-5xl">
            {t('title')}
          </h2>
          <p className="mt-3 text-fg-muted">{t('subtitle')}</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="mt-14 grid items-center gap-10 md:grid-cols-2"
        >
          {/* Phone frame with menu inside */}
          <div className="relative mx-auto w-full max-w-[300px]">
            <div className="relative aspect-[9/19.5] rounded-[2.5rem] border-[8px] border-fg/85 bg-fg/85 shadow-2xl">
              <div className="absolute inset-0 m-1 overflow-hidden rounded-[2rem] bg-bg">
                {/* Phone screen content */}
                <div className="flex h-full flex-col">
                  <div className="flex items-center justify-between border-b border-border bg-bg/85 px-4 py-3 backdrop-blur">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-subtle text-xs font-bold text-accent">
                        S
                      </span>
                      <span className="font-display text-base font-medium text-fg">Sery</span>
                    </div>
                    <span className="rounded-full border border-border-strong px-2 py-0.5 text-[8px] font-medium uppercase tracking-wider text-fg-muted">
                      Table 1
                    </span>
                  </div>

                  <div className="space-y-3 px-3 py-3">
                    <div className="overflow-hidden rounded-lg border border-border bg-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`${CDN}/salade-marocaine.png`}
                        alt=""
                        className="aspect-[4/3] w-full object-cover animate-ken-a will-change-transform"
                      />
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
                      <img
                        src={`${CDN}/tajine-poulet-citron.png`}
                        alt=""
                        className="aspect-[4/3] w-full object-cover animate-ken-b will-change-transform"
                      />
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

          {/* Annotations */}
          <ul className="space-y-5">
            {[
              { strong: 'Photos qui respirent.',                       body: 'Chaque plat s’anime doucement — l’œil est attiré, l’envie monte.' },
              { strong: 'Un tap sur « + », c’est dans le panier.', body: 'Pas de tunnel d’ajout — l’item file directement au panier en bas.' },
              { strong: 'La langue change avec le globe.',              body: 'Un client touriste lit l’anglais, un client marocain l’arabe. Sans rien faire de votre côté.' },
            ].map((row, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <p className="text-sm leading-relaxed text-fg">
                  <strong className="font-semibold">{row.strong}</strong>{' '}
                  <span className="text-fg-muted">{row.body}</span>
                </p>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  )
}
