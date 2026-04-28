'use client'

import { ShoppingBag } from 'lucide-react'
import { EmptyState } from '@/components/shared/empty-state'

export function EmptyStateDemo() {
  return (
    <EmptyState
      icon={ShoppingBag}
      title="No orders yet"
      description="Orders will appear here once customers start scanning QR codes."
      action={{ label: 'View menu preview', onClick: () => console.log('EmptyState action clicked') }}
    />
  )
}
