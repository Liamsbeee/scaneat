'use client'

import { useState, useTransition } from 'react'
import { Calendar, CircleSlash, Power, Tag } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  setSubscriptionStatus,
  setSubscriptionTier,
  setRestaurantActive,
  extendSubscriptionExpiry,
} from './actions'

interface Props {
  restaurantId: string
  currentStatus: string
  currentTier: string
  isActive: boolean
}

const STATUSES = [
  { value: 'trial',     label: 'Trial' },
  { value: 'active',    label: 'Active' },
  { value: 'expired',   label: 'Expired' },
  { value: 'cancelled', label: 'Cancelled' },
] as const

const TIERS = [
  { value: 'basic',   label: 'Basic' },
  { value: 'pro',     label: 'Pro' },
  { value: 'premium', label: 'Premium' },
] as const

const EXTEND_OPTIONS = [7, 14, 30, 90] as const

export function ActionsPanel({ restaurantId, currentStatus, currentTier, isActive }: Props) {
  const [pending, startTransition] = useTransition()
  const [pendingLabel, setPendingLabel] = useState<string | null>(null)

  function runAction(label: string, fn: () => Promise<{ error?: string }>) {
    setPendingLabel(label)
    startTransition(async () => {
      const result = await fn()
      setPendingLabel(null)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(`${label} updated`)
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="sm" disabled={pending}>
            <Tag className="h-4 w-4" /> Plan: <span className="capitalize">{currentTier}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {TIERS.map(t => (
            <DropdownMenuItem
              key={t.value}
              onClick={() =>
                runAction(`Plan → ${t.label}`, () => setSubscriptionTier(restaurantId, t.value))
              }
              className={t.value === currentTier ? 'bg-accent-subtle text-accent' : ''}
            >
              {t.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="sm" disabled={pending}>
            <CircleSlash className="h-4 w-4" /> Status: <span className="capitalize">{currentStatus}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {STATUSES.map(s => (
            <DropdownMenuItem
              key={s.value}
              onClick={() =>
                runAction(`Status → ${s.label}`, () => setSubscriptionStatus(restaurantId, s.value))
              }
              className={s.value === currentStatus ? 'bg-accent-subtle text-accent' : ''}
            >
              {s.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="sm" disabled={pending}>
            <Calendar className="h-4 w-4" /> Extend
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {EXTEND_OPTIONS.map(d => (
            <DropdownMenuItem
              key={d}
              onClick={() =>
                runAction(`+${d} days`, () => extendSubscriptionExpiry(restaurantId, d))
              }
            >
              + {d} days
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        variant={isActive ? 'destructive' : 'primary'}
        size="sm"
        disabled={pending}
        onClick={() =>
          runAction(
            isActive ? 'Suspend' : 'Reactivate',
            () => setRestaurantActive(restaurantId, !isActive),
          )
        }
      >
        <Power className="h-4 w-4" /> {isActive ? 'Suspend' : 'Reactivate'}
      </Button>

      {pendingLabel && <span className="self-center text-xs text-fg-muted">{pendingLabel}…</span>}
    </div>
  )
}
