'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'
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

type ServiceRequest = Tables<'service_requests'>
type Order = Tables<'orders'>
const OPEN = ['open', 'acknowledged'] as const

export function useServiceRequests(
  restaurantId: string,
  initialRequests: ServiceRequest[],
  serverUpdateStatus: (requestId: string, newStatus: string) => Promise<{ error?: string }>
) {
  const [requests, setRequests] = useState<ServiceRequest[]>(initialRequests)
  const knownIds = useRef(new Set(initialRequests.map(r => r.id)))
  const { playAlert } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const supabase = createBrowserClient()

  useEffect(() => {
    getOpenServiceRequests(restaurantId).then(cached => {
      if (cached.length > 0) setRequests(cached)
    })
  }, [restaurantId])

  useEffect(() => {
    putServiceRequests(requests)
  }, [requests])

  useEffect(() => {
    const filter = `restaurant_id=eq.${restaurantId}`
    const channel = supabase
      .channel(`waiter:${restaurantId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'service_requests', filter },
        payload => {
          const req = payload.new as ServiceRequest
          setRequests(prev => {
            if (prev.find(r => r.id === req.id)) return prev
            return [...prev, req]
          })
          if (!knownIds.current.has(req.id)) {
            knownIds.current.add(req.id)
            playAlert()
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'service_requests', filter },
        payload => {
          const updated = payload.new as ServiceRequest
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
          }
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, supabase, playAlert])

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
          .select('*')
          .eq('restaurant_id', restaurantId)
          .in('status', [...OPEN])
          .order('created_at', { ascending: true })
        if (data) setRequests(data)
      }
    },
    [isOnline, restaurantId, serverUpdateStatus, supabase]
  )

  return { requests, updateStatus }
}
