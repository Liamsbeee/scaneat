import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default:     'bg-fg/10 text-fg',
        accent:      'bg-accent-subtle text-accent',
        success:     'bg-success-subtle text-success',
        warning:     'bg-warning-subtle text-warning',
        danger:      'bg-danger-subtle text-danger',
        info:        'bg-info-subtle text-info',
        outline:     'border border-border text-fg',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
