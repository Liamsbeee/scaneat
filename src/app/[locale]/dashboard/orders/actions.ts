import { createClient } from '@/lib/supabase/server'

export type OrderStatus = 'all' | 'active' | 'completed' | 'cancelled'
export type OrderPeriod = 'today' | '7' | '30'

export interface OrderItem {
  id: string
  name: Record<string, string> | null
  quantity: number
  price: number
  note: string | null
}

export interface OrderRow {
  id: string
  order_number: number
  status: string
  total_amount: number
  customer_note: string | null
  created_at: string
  acknowledged_at: string | null
  ready_at: string | null
  served_at: string | null
  cancelled_at: string | null
  tables: { label: string | null; table_number: number } | null
  order_items: OrderItem[]
}

export interface ListOrdersResult {
  orders: OrderRow[]
  total: number
  pageCount: number
}

const PAGE_SIZE = 25

export async function listOrders({
  restaurantId,
  status = 'all',
  period = '30',
  page = 1,
}: {
  restaurantId: string
  status?: OrderStatus
  period?: OrderPeriod
  page?: number
}): Promise<ListOrdersResult> {
  const supabase = await createClient()

  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  const now = new Date()
  let sinceDate: string | null = null
  if (period === 'today') {
    sinceDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
  } else if (period === '7') {
    const d = new Date(now)
    d.setDate(d.getDate() - 7)
    sinceDate = d.toISOString()
  } else if (period === '30') {
    const d = new Date(now)
    d.setDate(d.getDate() - 30)
    sinceDate = d.toISOString()
  }

  let query = supabase
    .from('orders')
    .select(
      `id, order_number, status, total_amount, customer_note,
       created_at, acknowledged_at, ready_at, served_at, cancelled_at,
       tables(label, table_number),
       order_items(id, name, quantity, price, note)`,
      { count: 'exact' }
    )
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (status === 'active') {
    query = query.in('status', ['pending', 'acknowledged', 'ready'])
  } else if (status === 'completed') {
    query = query.eq('status', 'served')
  } else if (status === 'cancelled') {
    query = query.eq('status', 'cancelled')
  }

  if (sinceDate) {
    query = query.gte('created_at', sinceDate)
  }

  const { data, count, error } = await query
  if (error) throw error

  return {
    orders: (data ?? []) as unknown as OrderRow[],
    total: count ?? 0,
    pageCount: Math.ceil((count ?? 0) / PAGE_SIZE),
  }
}
