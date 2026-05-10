import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { MOROCCO_TEMPLATE } from '@/lib/menu-templates/morocco'
import { TemplatePicker } from '@/app/[locale]/onboarding/menu/_template-picker'

export default async function MenuTemplatesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/${locale}/sign-in`)

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, default_locale')
    .eq('owner_id', user.id)
    .limit(1)
  if (!restaurants || restaurants.length === 0) redirect(`/${locale}/onboarding`)

  return (
    <TemplatePicker
      locale={locale}
      restaurantLocale={restaurants[0].default_locale}
      template={MOROCCO_TEMPLATE}
      redirectTo={`/${locale}/dashboard/menu`}
      cancelLabel={{ fr: 'Annuler', 'ar-MA': 'إلغاء' }}
    />
  )
}
