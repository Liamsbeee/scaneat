'use client'

import { useMemo, useState } from 'react'
import { Bell, BellDot, BellOff, Wifi, WifiOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { useServiceRequests } from '@/hooks/use-service-requests'
import { useOrderQueue } from '@/hooks/use-order-queue'
import { useSoundAlert } from '@/hooks/use-sound-alert'
import { useOnlineStatus } from '@/hooks/use-online-status'
import { useTabFlash } from '@/hooks/use-tab-flash'
import { useServiceWorker } from '@/hooks/use-service-worker'
import { usePushNotifications } from '@/hooks/use-push-notifications'
import { ServiceCard } from './_service-card'
import { ReadyCard, type OrderWithItems } from './_ready-card'
import type { Tables } from '@/types/database'

type ServiceRequestWithTable = Tables<'service_requests'> & {
  tables: { label: string | null; table_number: number } | null
}

interface Props {
  restaurantId: string
  initialRequests: ServiceRequestWithTable[]
  initialReadyOrders: OrderWithItems[]
  updateServiceRequestStatus: (id: string, status: string) => Promise<{ error?: string }>
  updateOrderStatus: (id: string, status: string) => Promise<{ error?: string }>
}

export function WaiterBoard({
  restaurantId,
  initialRequests,
  initialReadyOrders,
  updateServiceRequestStatus,
  updateOrderStatus,
}: Props) {
  useServiceWorker()
  const t = useTranslations('waiter')

  const { requests, updateStatus: updateRequest } = useServiceRequests(
    restaurantId,
    initialRequests,
    updateServiceRequestStatus,
  )
  const { orders, updateStatus: updateOrder } = useOrderQueue(
    restaurantId,
    initialReadyOrders,
    updateOrderStatus
  )
  const { soundEnabled, toggleSound } = useSoundAlert()
  const isOnline = useOnlineStatus()
  const {
    isPushSupported,
    isSubscribed,
    isLoading: isPushLoading,
    subscribe,
    unsubscribe,
  } = usePushNotifications(restaurantId, 'waiter')

  const readyOrders = orders.filter(o => o.status === 'ready')
  const openRequests = requests.filter(r => r.status === 'open')
  const alertCount = openRequests.length + readyOrders.length
  useTabFlash(`(${alertCount}) Action needed!`, alertCount > 0)

  // Mobile shows one pane at a time via tabs; tablet+ keeps the 2-pane split.
  const [activeTab, setActiveTab] = useState<'requests' | 'ready'>('requests')

  // Group ready orders by table_id so the waiter sees "+ #002" on related
  // cards and can carry both to the same table in one trip.
  const tableGroups = useMemo(() => {
    const byTable = new Map<string, OrderWithItems[]>()
    for (const o of readyOrders) {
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
  }, [readyOrders])

  return (
    <div className="flex h-full flex-col">
      {/* Sub-header */}
      <div className="flex shrink-0 items-center justify-end gap-3 border-b border-border bg-surface/50 px-4 py-2">
        {isOnline ? (
          <span className="flex items-center gap-1.5 text-xs font-medium text-success">
            <Wifi className="h-3 w-3" />
            {t('live')}
          </span>
        ) : (
          <span className="flex items-center gap-1.5 rounded-md bg-warning-subtle px-2 py-1 text-xs font-medium text-warning">
            <WifiOff className="h-3 w-3" />
            {t('offline')}
          </span>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 px-2"
          onClick={toggleSound}
          title={soundEnabled ? t('sound.mute') : t('sound.enable')}
        >
          {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 text-fg-muted" />}
        </Button>

        {isPushSupported && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 px-2"
            onClick={isSubscribed ? unsubscribe : subscribe}
            disabled={isPushLoading}
            title={isSubscribed ? t('push.disable') : t('push.enable')}
          >
            <BellDot className={`h-4 w-4 ${isSubscribed ? 'text-accent' : 'text-fg-muted'}`} />
          </Button>
        )}
      </div>

      {/* Mobile tabs — hidden md+ */}
      <div className="flex shrink-0 gap-1 border-b border-border bg-surface px-2 py-2 md:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('requests')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'requests' ? 'bg-warning text-white' : 'bg-bg text-fg-muted'
          }`}
        >
          {t('serviceRequests')}
          {requests.length > 0 && (
            <span className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
              activeTab === 'requests' ? 'bg-white/25 text-white' : 'bg-warning text-white'
            }`}>
              {requests.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ready')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
            activeTab === 'ready' ? 'bg-success text-white' : 'bg-bg text-fg-muted'
          }`}
        >
          {t('readyOrders')}
          {readyOrders.length > 0 && (
            <span className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
              activeTab === 'ready' ? 'bg-white/25 text-white' : 'bg-success text-white'
            }`}>
              {readyOrders.length}
            </span>
          )}
        </button>
      </div>

      {/* Pane layout — single pane on mobile (active tab), two panes md+ */}
      <div className="grid flex-1 grid-cols-1 divide-y divide-border overflow-hidden md:grid-cols-2 md:divide-x md:divide-y-0">
        {/* Service requests */}
        <div className={`flex flex-col overflow-hidden ${activeTab !== 'requests' ? 'hidden md:flex' : ''}`}>
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
            <span className="text-sm font-semibold text-fg">{t('serviceRequests')}</span>
            {requests.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-warning text-xs font-bold text-white">
                {requests.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {requests.length === 0 ? (
              <p className="py-10 text-center text-sm text-fg-muted">{t('noRequests')}</p>
            ) : (
              requests.map(r => (
                <ServiceCard key={r.id} request={r} onUpdate={updateRequest} />
              ))
            )}
          </div>
        </div>

        {/* Ready to serve */}
        <div className={`flex flex-col overflow-hidden ${activeTab !== 'ready' ? 'hidden md:flex' : ''}`}>
          <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-3 py-2.5">
            <span className="text-sm font-semibold text-fg">{t('readyOrders')}</span>
            {readyOrders.length > 0 && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-success text-xs font-bold text-white">
                {readyOrders.length}
              </span>
            )}
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-2">
            {readyOrders.length === 0 ? (
              <p className="py-10 text-center text-sm text-fg-muted">{t('noReadyOrders')}</p>
            ) : (
              readyOrders.map(o => (
                <ReadyCard
                  key={o.id}
                  order={o}
                  onServe={id => updateOrder(id, 'served')}
                  relatedOrderNumbers={tableGroups.get(o.id)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
