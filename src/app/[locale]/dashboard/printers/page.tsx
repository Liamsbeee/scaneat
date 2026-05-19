import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { PrintersList } from './_list'
import { AddPrinterCard } from './_add-modal'
import { AdoptionWidget } from './_adoption-widget'

export const dynamic = 'force-dynamic'

export default async function PrintersPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, currency, default_locale')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!restaurant) redirect(`/${locale}/onboarding`)

  const { data: bridges } = await supabase
    .from('print_bridges')
    .select('id, name, role, status, machine_name, app_version, last_seen_at, last_printed_at, last_printed_order_id, prints_total, prints_30d, settings_json, token_prefix, created_at')
    .eq('restaurant_id', restaurant.id)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Imprimantes"
        description="Connectez votre imprimante de cuisine à ScanEat. Les commandes des clients s'impriment automatiquement."
      />

      <AdoptionWidget bridges={bridges ?? []} />

      <AddPrinterCard restaurantId={restaurant.id} />

      <PrintersList bridges={bridges ?? []} restaurantId={restaurant.id} />
    </div>
  )
}
