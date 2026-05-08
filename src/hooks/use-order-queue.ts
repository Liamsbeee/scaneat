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
export type OrderWithItems = Order & {
  order_items: OrderItem[]
  tables: { label: string | null; table_number: number } | null
}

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

  // Seed from idb on mount only when server provided no data
  useEffect(() => {
    if (initialOrders.length > 0) return
    getActiveOrders(restaurantId).then(cached => {
      if (cached.length > 0) setOrders(cached as OrderWithItems[])
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId])

  // Keep idb in sync whenever state changes
  useEffect(() => {
    putOrders(orders)
  }, [orders])

  // Realtime subscription
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null
    let cancelled = false

    const setup = async () => {
      // Force the auth session to load from cookies before subscribing.
      // Without this, Realtime can open the websocket as anon, and WALRUS
      // evaluates RLS with auth.uid() = null — orders never reach the client.
      const { data: { session } } = await supabase.auth.getSession()
      if (cancelled) return
      if (session?.access_token) {
        await supabase.realtime.setAuth(session.access_token)
      }

      const filter = `restaurant_id=eq.${restaurantId}`
      channel = supabase
        .channel(`kds:${restaurantId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'orders', filter },
          async payload => {
          const newOrder = payload.new as Order
          if (!isActive(newOrder.status)) return
          const [{ data: items }, { data: tableData }] = await Promise.all([
            supabase.from('order_items').select('*').eq('order_id', newOrder.id),
            supabase.from('tables').select('label, table_number').eq('id', newOrder.table_id).single(),
          ])
          const orderWithItems: OrderWithItems = {
            ...newOrder,
            order_items: items ?? [],
            tables: tableData ?? null,
          }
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
    }

    setup()
    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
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
          .select('*, order_items(*), tables(label, table_number)')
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
