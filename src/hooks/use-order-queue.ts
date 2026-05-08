'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  getActiveOrders,
  putOrders,
  patchOrderStatus as idbPatch,
  removeOrder,
} from '@/lib/idb/orders'
import {
  enqueuePendingAction,
  getAllPendingActions,
  clearPendingAction,
} from '@/lib/idb/pending-actions'
import { useSoundAlert } from './use-sound-alert'
import { useOnlineStatus } from './use-online-status'
import type { Tables } from '@/types/database'

type Order = Tables<'orders'>
type OrderItem = Tables<'order_items'>
export type OrderWithItems = Order & { order_items: OrderItem[] }

const ACTIVE = ['pending', 'acknowledged', 'preparing', 'ready'] as const
type ActiveStatus = (typeof ACTIVE)[number]

function isActive(status: string): status is ActiveStatus {
  return (ACTIVE as readonly string[]).includes(status)
}

export function useOrderQueue(
  restaurantId: string,
  initialOrders: OrderWithItems[],
  serverUpdateStatus: (orderId: string, newStatus: string) => Promise<{ error?: string }>,
  sendPush?: (restaurantId: string, payload: { title: string; body: string; url: string }) => Promise<void>,
  locale?: string,
) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders)
  const knownIds = useRef(new Set(initialOrders.map(o => o.id)))
  const { playAlert } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const supabase = createClient()

  // Seed from idb on mount (renders stale cache instantly)
  useEffect(() => {
    getActiveOrders(restaurantId).then(cached => {
      if (cached.length > 0) setOrders(cached)
    })
  }, [restaurantId])

  // Keep idb in sync whenever state changes
  useEffect(() => {
    putOrders(orders)
  }, [orders])

  // Realtime subscription
  useEffect(() => {
    const filter = `restaurant_id=eq.${restaurantId}`
    const channel = supabase
      .channel(`kds:${restaurantId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders', filter },
        async payload => {
          const newOrder = payload.new as Order
          if (!isActive(newOrder.status)) return
          const { data: items } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', newOrder.id)
          const orderWithItems: OrderWithItems = { ...newOrder, order_items: items ?? [] }
          setOrders(prev => {
            if (prev.find(o => o.id === newOrder.id)) return prev
            return [...prev, orderWithItems]
          })
          if (!knownIds.current.has(newOrder.id)) {
            knownIds.current.add(newOrder.id)
            playAlert()
            if (sendPush) {
              const L = locale ?? 'fr'
              const pushStrings: Record<string, { title: (n: number) => string; body: (c: number) => string }> = {
                fr:    { title: n => `Commande #${String(n).padStart(3, '0')}`, body: c => `${c} article${c !== 1 ? 's' : ''}` },
                en:    { title: n => `Order #${String(n).padStart(3, '0')}`,    body: c => `${c} item${c !== 1 ? 's' : ''}` },
                'ar-MA': { title: n => `طلب #${String(n).padStart(3, '0')}`,   body: c => `${c} عنصر` },
              }
              const s = pushStrings[L] ?? pushStrings['fr']
              const itemCount = (items ?? []).length
              sendPush(restaurantId, {
                title: s.title(newOrder.order_number),
                body: s.body(itemCount),
                url: `/${L}/kitchen`,
              }).catch(() => {})
            }
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter },
        payload => {
          const updated = payload.new as Order
          setOrders(prev =>
            prev
              .map(o => (o.id === updated.id ? { ...o, ...updated } : o))
              .filter(o => isActive(o.status))
          )
          if (!isActive(updated.status)) removeOrder(updated.id)
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [restaurantId, supabase, playAlert, sendPush, locale])

  // Replay pending actions when back online
  useEffect(() => {
    if (!isOnline) return
    getAllPendingActions().then(async pending => {
      for (const action of pending) {
        if (action.type !== 'update_order_status') continue
        const result = await serverUpdateStatus(action.id, action.newStatus)
        if (!result.error && action.key != null) await clearPendingAction(action.key)
      }
    })
  }, [isOnline, serverUpdateStatus])

  const updateStatus = useCallback(
    async (orderId: string, newStatus: string) => {
      // Optimistic update
      setOrders(prev =>
        prev
          .map(o => (o.id === orderId ? { ...o, status: newStatus } : o))
          .filter(o => isActive(o.status))
      )
      await idbPatch(orderId, newStatus)
      if (!isActive(newStatus)) removeOrder(orderId)

      if (!isOnline) {
        await enqueuePendingAction({
          type: 'update_order_status',
          id: orderId,
          newStatus,
          ts: Date.now(),
        })
        return
      }

      const result = await serverUpdateStatus(orderId, newStatus)
      if (result.error) {
        // Re-fetch to restore server truth on error
        const { data } = await supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('restaurant_id', restaurantId)
          .in('status', [...ACTIVE])
          .order('created_at', { ascending: true })
        if (data) setOrders(data as OrderWithItems[])
      }
    },
    [isOnline, restaurantId, serverUpdateStatus, supabase]
  )

  return { orders, updateStatus }
}
