import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { SettingsForm } from './_form'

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
    .select('id, name, default_locale, currency, theme_accent, logo_url')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!restaurant) redirect(`/${locale}/onboarding`)

  const narrowed = {
    ...restaurant,
    default_locale: (['ar-MA', 'fr', 'en'] as const).includes(
      restaurant.default_locale as 'ar-MA' | 'fr' | 'en',
    )
      ? (restaurant.default_locale as 'ar-MA' | 'fr' | 'en')
      : 'fr',
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('description')} />
      <SettingsForm restaurant={narrowed} />
    </div>
  )
}
