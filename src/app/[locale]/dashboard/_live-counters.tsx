'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Props {
  restaurantId: string
  initialPending: number
  initialOpenRequests: number
}

export function LiveCounters({ restaurantId, initialPending, initialOpenRequests }: Props) {
  const [pending, setPending] = useState(initialPending)
  const [openReqs, setOpenReqs] = useState(initialOpenRequests)
  const supabase = createClient()

  useEffect(() => {
    const filter = `restaurant_id=eq.${restaurantId}`
    const channel = supabase
      .channel(`dash-counters:${restaurantId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter }, async () => {
        const { count } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .eq('restaurant_id', restaurantId)
          .eq('status', 'pending')
        setPending(count ?? 0)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'service_requests', filter }, async () => {
        const { count } = await supabase
          .from('service_requests')
          .select('*', { count: 'exact', head: true })
          .eq('restaurant_id', restaurantId)
          .in('status', ['open', 'acknowledged'])
        setOpenReqs(count ?? 0)
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, supabase])

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-lg border border-border bg-surface px-4 py-3">
        <p className="text-xs font-medium text-fg-muted">Pending orders</p>
        <p className="mt-1 text-3xl font-bold text-fg">{pending}</p>
        {pending > 0 && (
          <p className="mt-0.5 text-xs text-warning">Waiting for kitchen acknowledgement</p>
        )}
      </div>
      <div className="rounded-lg border border-border bg-surface px-4 py-3">
        <p className="text-xs font-medium text-fg-muted">Open service requests</p>
        <p className="mt-1 text-3xl font-bold text-fg">{openReqs}</p>
        {openReqs > 0 && (
          <p className="mt-0.5 text-xs text-warning">Needs waiter attention</p>
        )}
      </div>
    </div>
  )
}
