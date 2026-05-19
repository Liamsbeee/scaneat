import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { SettingsForm } from './_form'
import { OperationsCard } from './_operations'

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('dashboard.settings')
  const supabase = await createClient()
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, default_locale, currency, theme_accent, logo_url, is_paused, auto_send_to_kitchen, service_hours_json, timezone')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!restaurant) redirect(`/${locale}/onboarding`)

  const narrowed = {
    id: restaurant.id,
    name: restaurant.name,
    default_locale: (['ar-MA', 'fr', 'en'] as const).includes(
      restaurant.default_locale as 'ar-MA' | 'fr' | 'en',
    )
      ? (restaurant.default_locale as 'ar-MA' | 'fr' | 'en')
      : 'fr',
    currency: restaurant.currency,
    theme_accent: restaurant.theme_accent,
    logo_url: restaurant.logo_url,
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('description')} />
      <SettingsForm restaurant={narrowed} />
      <OperationsCard
        restaurant={{
          id: restaurant.id,
          is_paused: restaurant.is_paused,
          auto_send_to_kitchen: restaurant.auto_send_to_kitchen,
          service_hours_json: restaurant.service_hours_json,
          timezone: restaurant.timezone,
        }}
      />
    </div>
  )
}
