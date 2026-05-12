'use client'

import { useMemo } from 'react'
import { Bell, BellDot, BellOff, Maximize2, Minimize2, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFullscreen } from '@/hooks/use-fullscreen'
import { useOrderQueue } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
import { usePushNotifications } from '@/hooks/use-push-notifications'
import { useServiceWorker } from '@/hooks/use-service-worker'
import { OrderCard, type OrderWithItems } from './_order-card'

/** Build a map: order.id → array of OTHER active order numbers at the same
 *  table. Used to surface a "+ #002" badge so the kitchen preps related
 *  orders together. */
function buildTableGroups(orders: OrderWithItems[]): Map<string, number[]> {
  const byTable = new Map<string, OrderWithItems[]>()
  for (const o of orders) {
    if (!o.table_id) continue
    const arr = byTable.get(o.table_id) ?? []
    arr.push(o)
    byTable.set(o.table_id, arr)
  }
  const result = new Map<string, number[]>()
  Array.from(byTable.values()).forEach(group => {
    if (group.length < 2) return
    for (const o of group) {
      const others = group
        .filter(g => g.id !== o.id)
        .map(g => g.order_number)
        .sort((a, b) => a - b)
      result.set(o.id, others)
    }
  })
  return result
}

const COLUMNS = [
  { status: 'pending',      label: 'New' },
  { status: 'acknowledged', label: 'Acknowledged' },
  { status: 'preparing',    label: 'Preparing' },
  { status: 'ready',        label: 'Ready' },
] as const

interface Props {
  restaurantId: string
  initialOrders: OrderWithItems[]
  locale: string
  updateOrderStatus: (orderId: string, newStatus: string) => Promise<{ error?: string }>
}

export function KDSBoard({ restaurantId, initialOrders, locale, updateOrderStatus }: Props) {
  useServiceWorker()

  const { orders, updateStatus } = useOrderQueue(
    restaurantId,
    initialOrders,
    updateOrderStatus,
  )
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const {
    isPushSupported,
    isSubscribed,
    isLoading: isPushLoading,
    subscribe,
    unsubscribe,
  } = usePushNotifications(restaurantId)

  const pendingCount = orders.filter(o => o.status === 'pending').length
  useTabFlash(`(${pendingCount}) New orders!`, pendingCount > 0)

  const tableGroups = useMemo(() => buildTableGroups(orders), [orders])

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header: status indicators */}
      <div className="flex shrink-0 items-center justify-end gap-3 border-b border-border bg-surface/50 px-4 py-2">
        {isOnline ? (
          <span className="flex items-center gap-1.5 text-xs font-medium text-success">
            <Wifi className="h-3 w-3" />
            Live
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-md bg-warning-subtle px-2 py-1 text-xs font-medium text-warning">
            <WifiOff className="h-3 w-3" />
            Offline — changes queued
          </span>
        )}

        {/* Sound toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-2"
          onClick={toggleSound}
          title={soundEnabled ? 'Mute alerts' : 'Enable alerts'}
        >
          {soundEnabled
            ? <Bell className="h-4 w-4" />
            : <BellOff className="h-4 w-4 text-fg-muted" />}
        </Button>

        {/* Push notifications toggle (hidden on unsupported browsers) */}
        {isPushSupported && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 px-2"
            onClick={isSubscribed ? unsubscribe : subscribe}
            disabled={isPushLoading}
            title={isSubscribed ? 'Disable push notifications' : 'Enable push notifications'}
          >
            <BellDot
              className={`h-4 w-4 ${isSubscribed ? 'text-accent' : 'text-fg-muted'}`}
            />
          </Button>
        )}

        {/* Fullscreen toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-2"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen
            ? <Minimize2 className="h-4 w-4" />
            : <Maximize2 className="h-4 w-4" />}
        </Button>
      </div>

      {/* 4-column Kanban */}
      <div className="grid flex-1 grid-cols-4 divide-x divide-border overflow-hidden">
        {COLUMNS.map(col => {
          const colOrders = orders.filter(o => o.status === col.status)
          return (
            <div key={col.status} className="flex flex-col overflow-hidden">
              <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
                <span className="text-sm font-semibold text-fg">{col.label}</span>
                {colOrders.length > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                    {colOrders.length}
                  </span>
                )}
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-2">
                {colOrders.length === 0 ? (
                  <p className="py-10 text-center text-sm text-fg-muted">—</p>
                ) : (
                  colOrders.map(order => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      onAction={updateStatus}
                      locale={locale}
                      relatedOrderNumbers={tableGroups.get(order.id)}
                    />
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
