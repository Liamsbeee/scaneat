import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { SettingsForm } from './_form'

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, default_locale, currency, theme_accent, logo_url')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!restaurant) redirect(`/${locale}/onboarding`)

  // Narrow default_locale to the union the form expects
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
      <PageHeader title="Settings" description="Configure your restaurant." />
      <SettingsForm restaurant={narrowed} />
    </div>
  )
}
