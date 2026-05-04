'use client'

import { Bell, BellOff, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useServiceRequests } from '@/hooks/use-service-requests'
import { useOrderQueue } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
import { ServiceCard } from './_service-card'
import { ReadyCard, type OrderWithItems } from './_ready-card'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'>

interface Props {
  restaurantId: string
  initialRequests: ServiceRequest[]
  initialReadyOrders: OrderWithItems[]
  locale: string
  updateServiceRequestStatus: (id: string, status: string) => Promise<{ error?: string }>
  updateOrderStatus: (id: string, status: string) => Promise<{ error?: string }>
}

export function WaiterBoard({
  restaurantId,
  initialRequests,
  initialReadyOrders,
  locale,
  updateServiceRequestStatus,
  updateOrderStatus,
}: Props) {
  const { requests, updateStatus: updateRequest } = useServiceRequests(
    restaurantId,
    initialRequests,
    updateServiceRequestStatus
  )
  const { orders, updateStatus: updateOrder } = useOrderQueue(
    restaurantId,
    initialReadyOrders,
    updateOrderStatus
  )
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()

  const readyOrders = orders.filter(o => o.status === 'ready')
  const openRequests = requests.filter(r => r.status === 'open')
  const alertCount = openRequests.length + readyOrders.length
  useTabFlash(`(${alertCount}) Action needed!`, alertCount > 0)

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header */}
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
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleSound}
          title={soundEnabled ? 'Mute alerts' : 'Enable alerts'}
        >
          {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 text-fg-muted" />}
        </Button>
      </div>

      {/* Two-panel layout */}
      <div className="grid flex-1 grid-cols-2 divide-x divide-border overflow-hidden">
        {/* Left: Service requests */}
        <div className="flex flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
            <span className="text-sm font-semibold text-fg">Service Requests</span>
            {requests.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-warning text-xs font-bold text-white">
                {requests.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {requests.length === 0 ? (
              <p className="py-10 text-center text-sm text-fg-muted">No pending requests</p>
            ) : (
              requests.map(r => (
                <ServiceCard key={r.id} request={r} onUpdate={updateRequest} />
              ))
            )}
          </div>
        </div>

        {/* Right: Ready to serve */}
        <div className="flex flex-col overflow-hidden">
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
            <span className="text-sm font-semibold text-fg">Ready to Serve</span>
            {readyOrders.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success text-xs font-bold text-white">
                {readyOrders.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {readyOrders.length === 0 ? (
              <p className="py-10 text-center text-sm text-fg-muted">No orders ready yet</p>
            ) : (
              readyOrders.map(o => (
                <ReadyCard
                  key={o.id}
                  order={o}
                  onServe={id => updateOrder(id, 'served')}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
