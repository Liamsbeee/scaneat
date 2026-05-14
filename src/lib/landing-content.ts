/** Marketing-only data: pricing tiers + WhatsApp deep-link helper.
 *  All copy is i18n-keyed; this file holds only the numbers and structure. */

export interface SaasPlan {
  tier: 'basic' | 'pro' | 'premium'
  priceMonthly: number
  features: string[]
  highlight?: boolean
}

export interface StandPack {
  tier: 'wood' | 'glass'
  priceFor10: number
  pricePerStand: number
  highlight?: boolean
}

export const SAAS_PLANS: SaasPlan[] = [
  {
    tier: 'basic',
    priceMonthly: 199,
    features: [
      'feat.tables_10',
      'feat.items_50',
      'feat.locales_3',
      'feat.kds',
      'feat.waiter_board',
      'feat.push',
    ],
  },
  {
    tier: 'pro',
    priceMonthly: 399,
    highlight: true,
    features: [
      'feat.tables_25',
      'feat.items_unlimited',
      'feat.locales_3',
      'feat.kds',
      'feat.waiter_board',
      'feat.push',
      'feat.analytics',
      'feat.ai_images',
    ],
  },
  {
    tier: 'premium',
    priceMonthly: 699,
    features: [
      'feat.tables_unlimited',
      'feat.items_unlimited',
      'feat.locales_3',
      'feat.kds',
      'feat.waiter_board',
      'feat.push',
      'feat.analytics',
      'feat.ai_images',
      'feat.custom_domain',
      'feat.priority_support',
    ],
  },
]

/** Two materials offered. Standard pack is 10 stands; per-stand pricing is
 *  surfaced so owners with a different table count can scale up or down. */
export const STAND_PACKS: StandPack[] = [
  { tier: 'wood',  priceFor10: 349, pricePerStand: 35, highlight: true },
  { tier: 'glass', priceFor10: 699, pricePerStand: 65 },
]

/** Build a wa.me deep link with a prefilled message. Returns null when the
 *  WhatsApp number env var is missing — callers should disable the CTA in
 *  that case rather than render a broken link. */
export function buildWhatsAppHref(message: string): string | null {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '')
  if (!number) return null
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}
