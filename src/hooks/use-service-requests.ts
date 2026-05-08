'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  getOpenServiceRequests,
  putServiceRequests,
  patchRequestStatus as idbPatch,
  removeServiceRequest,
} from '@/lib/idb/service-requests'
import {
  enqueuePendingAction,
  getAllPendingActions,
  clearPendingAction,
} from '@/lib/idb/pending-actions'
import { useSoundAlert } from './use-sound-alert'
import { useOnlineStatus } from './use-online-status'
import type { Tables } from '@/types/database'

type ServiceRequestWithTable = Tables<'service_requests'> & {
  tables: { label: string | null; table_number: number } | null
}
type Order = Tables<'orders'>
const OPEN = ['open', 'acknowledged'] as const
const SELECT_WITH_TABLE = '*, tables(label, table_number)' as const

const TYPE_LABELS: Record<string, Record<string, string>> = {
  fr:      { call_waiter: 'Appel serveur', request_bill: 'Addition', request_water: 'Eau' },
  en:      { call_waiter: 'Call waiter',   request_bill: 'Bill',     request_water: 'Water' },
  'ar-MA': { call_waiter: 'استدعاء نادل',  request_bill: 'الفاتورة', request_water: 'ماء' },
}

export function useServiceRequests(
  restaurantId: string,
  initialRequests: ServiceRequestWithTable[],
  serverUpdateStatus: (requestId: string, newStatus: string) => Promise<{ error?: string }>,
  sendPush?: (restaurantId: string, payload: { title: string; body: string; url: string }) => Promise<void>,
  locale?: string,
) {
  const [requests, setRequests] = useState<ServiceRequestWithTable[]>(initialRequests)
  const knownIds = useRef(new Set(initialRequests.map(r => r.id)))
  const { playAlert } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const supabase = createClient()

  useEffect(() => {
    if (initialRequests.length > 0) return  // server data takes priority over IDB cache
    getOpenServiceRequests(restaurantId).then(cached => {
      if (cached.length > 0) setRequests(cached as ServiceRequestWithTable[])
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId])

  useEffect(() => {
    putServiceRequests(requests)
  }, [requests])

  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null
    let cancelled = false

    const setup = async () => {
      // Force auth session to load before subscribing — see use-order-queue.ts
      // for why (anon JWT → null auth.uid() → policies return false → no events).
      const { data: { session } } = await supabase.auth.getSession()
      if (cancelled) return
      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token)
      }

      const filter = `restaurant_id=eq.${restaurantId}`
      channel = supabase
        .channel(`waiter:${restaurantId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'service_requests', filter },
          async payload => {
          const raw = payload.new as ServiceRequestWithTable
          if (knownIds.current.has(raw.id)) return
          knownIds.current.add(raw.id)
          // Fetch full row with table join (Realtime payload has no joins)
          const { data } = await supabase
            .from('service_requests')
            .select(SELECT_WITH_TABLE)
            .eq('id', raw.id)
            .single()
          const req = (data ?? raw) as ServiceRequestWithTable
          setRequests(prev => prev.find(r => r.id === req.id) ? prev : [...prev, req])
          playAlert()
          if (sendPush) {
            const L = locale ?? 'fr'
            const labels = TYPE_LABELS[L] ?? TYPE_LABELS['fr']
            const typeLabel = labels[req.type] ?? req.type
            const tableStr = req.tables ? ` — ${req.tables.label} ${req.tables.table_number}` : ''
            sendPush(restaurantId, {
              title: `${typeLabel}${tableStr}`,
              body: req.note ?? '',
              url: `/${L}/waiter`,
            }).catch(() => {})
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'service_requests', filter },
        payload => {
          const updated = payload.new as ServiceRequestWithTable
          setRequests(prev =>
            prev
              .map(r => (r.id === updated.id ? updated : r))
              .filter(r => r.status !== 'resolved')
          )
          if (updated.status === 'resolved') removeServiceRequest(updated.id)
        }
      )
      // Alert waiter when an order becomes 'ready'
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter },
        payload => {
          const updated = payload.new as Order
          const alertKey = `ready:${updated.id}`
          if (updated.status === 'ready' && !knownIds.current.has(alertKey)) {
            knownIds.current.add(alertKey)
            playAlert()
            if (sendPush) {
              const L = locale ?? 'fr'
              const orderLabels: Record<string, string> = {
                fr: `Commande #${String(updated.order_number).padStart(3, '0')} prête`,
                en: `Order #${String(updated.order_number).padStart(3, '0')} ready`,
                'ar-MA': `طلب #${String(updated.order_number).padStart(3, '0')} جاهز`,
              }
              sendPush(restaurantId, {
                title: orderLabels[L] ?? orderLabels['fr'],
                body: '',
                url: `/${L}/waiter`,
              }).catch(() => {})
            }
          }
        }
      )
      .subscribe()
    }

    setup()
    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [restaurantId, supabase, playAlert, sendPush, locale])

  useEffect(() => {
    if (!isOnline) return
    getAllPendingActions().then(async pending => {
      for (const action of pending) {
        if (action.type !== 'update_service_request_status') continue
        const result = await serverUpdateStatus(action.id, action.newStatus)
        if (!result.error && action.key != null) await clearPendingAction(action.key)
      }
    })
  }, [isOnline, serverUpdateStatus])

  const updateStatus = useCallback(
    async (requestId: string, newStatus: string) => {
      setRequests(prev =>
        prev
          .map(r => (r.id === requestId ? { ...r, status: newStatus } : r))
          .filter(r => r.status !== 'resolved')
      )
      await idbPatch(requestId, newStatus)
      if (newStatus === 'resolved') removeServiceRequest(requestId)

      if (!isOnline) {
        await enqueuePendingAction({
          type: 'update_service_request_status',
          id: requestId,
          newStatus,
          ts: Date.now(),
        })
        return
      }

      const result = await serverUpdateStatus(requestId, newStatus)
      if (result.error) {
        const { data } = await supabase
          .from('service_requests')
          .select(SELECT_WITH_TABLE)
          .eq('restaurant_id', restaurantId)
          .in('status', [...OPEN])
          .order('created_at', { ascending: true })
        if (data) setRequests(data as ServiceRequestWithTable[])
      }
    },
    [isOnline, restaurantId, serverUpdateStatus, supabase]
  )

  return { requests, updateStatus }
}
