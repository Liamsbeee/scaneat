'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatPrice } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { MenuMessages } from '../../_messages'

interface OrderStatus {
  order_number: number
  status: string
  total_amount: number
  created_at: string
  acknowledged_at: string | null
  ready_at: string | null
  served_at: string | null
}

interface Props {
  qrToken: string
  orderId: string
  initial: OrderStatus
  currency: string
  messages: MenuMessages
}

const STATUS_VARIANT: Record<string, 'info' | 'accent' | 'success' | 'danger' | 'default'> = {
  pending:      'info',
  acknowledged: 'info',
  preparing:    'accent',
  ready:        'success',
  served:       'success',
  cancelled:    'danger',
}

export function OrderConfirmation({ qrToken, orderId, initial, currency, messages }: Props) {
  const [status, setStatus] = useState<OrderStatus>(initial)

  useEffect(() => {
    if (status.status === 'served' || status.status === 'cancelled') return
    const supabase = createClient()
    const interval = setInterval(async () => {
      const { data } = await supabase.rpc('get_order_status', {
        p_order_id: orderId,
        p_qr_token: qrToken,
      })
      if (data) setStatus(data as unknown as OrderStatus)
    }, 5000)
    return () => clearInterval(interval)
  }, [orderId, qrToken, status.status])

  const statusKey = status.status as keyof MenuMessages['orderStatus']
  const statusLabel = messages.orderStatus[statusKey] ?? status.status

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center py-8 text-center">
        <CheckCircle2 className="h-12 w-12 text-success" strokeWidth={1.5} />
        <p className="mt-3 text-xl font-semibold text-fg">{messages.orderConfirmed}</p>
        <p className="mt-1 text-fg-muted">
          {messages.orderNumber}<span className="nums">{status.order_number}</span>
        </p>
      </div>

      <Card>
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-fg-muted">{messages.status}</span>
            <Badge variant={STATUS_VARIANT[status.status] ?? 'default'}>{statusLabel}</Badge>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm text-fg-muted">{messages.total}</span>
            <span className="font-semibold text-fg nums">{formatPrice(status.total_amount, currency)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
