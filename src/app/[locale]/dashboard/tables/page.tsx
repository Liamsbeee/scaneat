import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { TableList } from './_table-list'
import { TableDialog } from './_table-dialog'

export default async function TablesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  if (!restaurant) redirect(`/${locale}/onboarding`)

  const { data: tables } = await supabase
    .from('tables')
    .select('id, table_number, qr_token, label, is_active, current_status')
    .eq('restaurant_id', restaurant.id)
    .order('table_number')

  const suggestedNumber = (tables ?? []).reduce((max, t) => Math.max(max, t.table_number), 0) + 1

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tables"
        description="Each table gets its own QR code. Customers scan to view the menu and order."
        actions={
          <div className="flex gap-2">
            {(tables?.length ?? 0) > 0 && (
              <Button asChild variant="secondary">
                <Link href={`/${locale}/dashboard/tables/print`} target="_blank">Print all QR codes</Link>
              </Button>
            )}
            <TableDialog
              restaurantId={restaurant.id}
              suggestedNumber={suggestedNumber}
              trigger={<Button><Plus className="h-4 w-4" /> New table</Button>}
            />
          </div>
        }
      />

      <TableList
        restaurantId={restaurant.id}
        suggestedNumber={suggestedNumber}
        tables={tables ?? []}
      />
    </div>
  )
}
