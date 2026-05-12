'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { createClient } from '@/lib/supabase/client'

interface Props {
  restaurantId: string
  initialPending: number
  initialOpenRequests: number
}

export function LiveCounters({ restaurantId, initialPending, initialOpenRequests }: Props) {
  const t = useTranslations('dashboard.overview')
  const [pending, setPending] = useState(initialPending)
  const [openReqs, setOpenReqs] = useState(initialOpenRequests)
  const supabase = createClient()

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null
    let cancelled = false

    const setup = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (cancelled) return
      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token)
      }

      const filter = `restaurant_id=eq.${restaurantId}`
      channel = supabase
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
    }

    setup()
    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [restaurantId, supabase])

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-lg border border-border bg-surface px-4 py-3">
        <p className="text-xs font-medium text-fg-muted">{t('pendingOrders')}</p>
        <p className="mt-1 text-3xl font-bold text-fg">{pending}</p>
        {pending > 0 && (
          <p className="mt-0.5 text-xs text-warning">{t('pendingOrdersHint')}</p>
        )}
      </div>
      <div className="rounded-lg border border-border bg-surface px-4 py-3">
        <p className="text-xs font-medium text-fg-muted">{t('openRequests')}</p>
        <p className="mt-1 text-3xl font-bold text-fg">{openReqs}</p>
        {openReqs > 0 && (
          <p className="mt-0.5 text-xs text-warning">{t('openRequestsHint')}</p>
        )}
      </div>
    </div>
  )
}
