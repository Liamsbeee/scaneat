import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getStaffContext } from '@/lib/staff-context'
import { WaiterBoard } from './_waiter-board'
import {
  updateServiceRequestStatusAction,
  updateOrderStatusForWaiterAction,
} from './actions'
import type { Tables } from '@/types/database'

type OrderWithItems = Tables<'orders'> & {
  order_items: Tables<'order_items'>[]
  tables: { label: string | null; table_number: number } | null
}
type ServiceRequestWithTable = Tables<'service_requests'> & {
  tables: { label: string | null; table_number: number } | null
}

export default async function WaiterPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()
  if (!ctx) redirect(`/${locale}/sign-in`)

  const supabase = await createClient()

  const [{ data: requests }, { data: readyOrders }] = await Promise.all([
    supabase
      .from('service_requests')
      .select('*, tables(label, table_number)')
      .eq('restaurant_id', ctx.restaurantId)
      .in('status', ['open', 'acknowledged'])
      .order('created_at', { ascending: true }),
    supabase
      .from('orders')
      .select('*, order_items(*), tables(label, table_number)')
      .eq('restaurant_id', ctx.restaurantId)
      .eq('status', 'ready')
      .order('ready_at', { ascending: true }),
  ])

  return (
    <WaiterBoard
      restaurantId={ctx.restaurantId}
      locale={locale}
      initialRequests={(requests ?? []) as ServiceRequestWithTable[]}
      initialReadyOrders={(readyOrders ?? []) as OrderWithItems[]}
      updateServiceRequestStatus={updateServiceRequestStatusAction}
      updateOrderStatus={updateOrderStatusForWaiterAction}
    />
  )
}
