'use client'

import { useEffect, useState } from 'react'
import { Bell, CreditCard, Droplets } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Tables } from '@/types/database'

type ServiceRequest = Tables<'service_requests'>

const TYPE_ICONS = {
  call_waiter:   Bell,
  request_bill:  CreditCard,
  request_water: Droplets,
}

const TYPE_LABELS: Record<string, string> = {
  call_waiter:   'Call waiter',
  request_bill:  'Request bill',
  request_water: 'Request water',
}

const STATUS_COLORS: Record<string, string> = {
  open:         'border-warning bg-warning-subtle',
  acknowledged: 'border-border bg-surface',
}

function useElapsed(createdAt: string): string {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000)
    return () => clearInterval(id)
  }, [])
  const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60_000)
  if (mins < 1) return 'Just now'
  return `${mins}m ago`
}

interface Props {
  request: ServiceRequest
  onUpdate: (id: string, newStatus: string) => void
}

export function ServiceCard({ request, onUpdate }: Props) {
  const elapsed = useElapsed(request.created_at)
  const Icon = TYPE_ICONS[request.type as keyof typeof TYPE_ICONS] ?? Bell

  return (
    <div
      className={`rounded-lg border-2 p-3 transition-all ${STATUS_COLORS[request.status] ?? 'border-border bg-surface'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 shrink-0 text-fg-muted" />
          <span className="text-sm font-semibold text-fg">
            {TYPE_LABELS[request.type] ?? request.type}
          </span>
        </div>
        <span className="shrink-0 text-xs text-fg-muted">{elapsed}</span>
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
            Acknowledge
          </Button>
        )}
        <Button
          size="sm"
          className="flex-1"
          onClick={() => onUpdate(request.id, 'resolved')}
        >
          Done ✓
        </Button>
      </div>
    </div>
  )
}
