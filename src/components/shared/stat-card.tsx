import { type LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string | number
  delta?: { value: string; positive: boolean }
  icon?: LucideIcon
  className?: string
}

export function StatCard({ label, value, delta, icon: Icon, className }: StatCardProps) {
  return (
    <Card className={cn('p-0', className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-2">
            <p className="text-sm text-fg-muted">{label}</p>
            <p className="nums text-3xl font-semibold tracking-tight text-fg">{value}</p>
            {delta && (
              <p
                className={cn(
                  'text-xs font-medium',
                  delta.positive ? 'text-success' : 'text-danger',
                )}
              >
                {delta.positive ? '↑' : '↓'} {delta.value}
              </p>
            )}
          </div>
          {Icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-accent-subtle">
              <Icon className="h-5 w-5 text-accent" strokeWidth={1.5} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
