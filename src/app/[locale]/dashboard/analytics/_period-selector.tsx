'use client'

import { useRouter, usePathname } from 'next/navigation'

const OPTIONS = [
  { label: '7 days', value: 7 },
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
] as const

interface Props {
  current: number
}

export function PeriodSelector({ current }: Props) {
  const router = useRouter()
  const pathname = usePathname()

  return (
    <div className="flex gap-1 rounded-md border border-border bg-surface p-1">
      {OPTIONS.map(({ label, value }) => (
        <button
          key={value}
          onClick={() => router.push(`${pathname}?days=${value}`)}
          className={[
            'rounded-xs px-3 py-1.5 text-sm font-medium transition-colors',
            current === value
              ? 'bg-accent text-white'
              : 'text-fg-muted hover:text-fg',
          ].join(' ')}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
