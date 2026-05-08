'use client'

import { useEffect, useState } from 'react'
import { Bell, CreditCard, Droplets } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'> & {
  tables: { label: string | null; table_number: number } | null
}

const TYPE_ICONS = {
  call_waiter:   Bell,
  request_bill:  CreditCard,
  request_water: Droplets,
}

const STATUS_COLORS: Record<string, string> = {
  open:         'border-warning bg-warning-subtle',
  acknowledged: 'border-border bg-surface',
}

function useElapsedMins(createdAt: string): number {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(tick => tick + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 60_000)
}

interface Props {
  request: ServiceRequest
  onUpdate: (id: string, newStatus: string) => void
}

export function ServiceCard({ request, onUpdate }: Props) {
  const t = useTranslations('waiter')
  const elapsedMins = useElapsedMins(request.created_at)
  const elapsed = elapsedMins < 1 ? t('elapsed.justNow') : t('elapsed.minutesAgo', { n: elapsedMins })

  const typeLabels: Record<string, string> = {
    call_waiter:   t('requestTypes.call_waiter'),
    request_bill:  t('requestTypes.request_bill'),
    request_water: t('requestTypes.request_water'),
  }

  const Icon = TYPE_ICONS[request.type as keyof typeof TYPE_ICONS] ?? Bell

  return (
    <div
      className={`rounded-lg border-2 p-3 transition-all ${STATUS_COLORS[request.status] ?? 'border-border bg-surface'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 shrink-0 text-fg-muted" />
          <span className="text-sm font-semibold text-fg">
            {typeLabels[request.type] ?? request.type}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {request.tables && (
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-white">
              {request.tables.label} {request.tables.table_number}
            </span>
          )}
          <span className="text-xs text-fg-muted" suppressHydrationWarning>{elapsed}</span>
        </div>
      </div>

      {request.note && (
        <p className="mt-1.5 text-xs text-fg-muted">📝 {request.note}</p>
      )}

      <div className="mt-3 flex gap-2">
        {request.status === 'open' && (
          <Button
            size="sm"
            variant="secondary"
            className="flex-1"
            onClick={() => onUpdate(request.id, 'acknowledged')}
          >
            {t('actions.acknowledge')}
          </Button>
        )}
        <Button
          size="sm"
          className="flex-1"
          onClick={() => onUpdate(request.id, 'resolved')}
        >
          {t('actions.done')} ✓
        </Button>
      </div>
    </div>
  )
}
