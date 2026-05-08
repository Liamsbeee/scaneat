import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getStaffContext } from '@/lib/staff-context'
import { KDSBoard } from './_kds-board'
import { updateOrderStatusAction } from './actions'
import type { Tables } from '@/types/database'

type OrderWithItems = Tables<'orders'> & {
  order_items: Tables<'order_items'>[]
  tables: { label: string | null; table_number: number } | null
}

const ACTIVE_STATUSES = ['pending', 'acknowledged', 'preparing', 'ready']

export default async function KitchenPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()
  if (!ctx) redirect(`/${locale}/sign-in`)

  const supabase = await createClient()
  const { data: orders } = await supabase
    .from('orders')
    .select('*, order_items(*), tables(label, table_number)')
    .eq('restaurant_id', ctx.restaurantId)
    .in('status', ACTIVE_STATUSES)
    .order('created_at', { ascending: true })

  return (
    <KDSBoard
      restaurantId={ctx.restaurantId}
      initialOrders={(orders ?? []) as OrderWithItems[]}
      locale={locale}
      updateOrderStatus={updateOrderStatusAction}
    />
  )
}
