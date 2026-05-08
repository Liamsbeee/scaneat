'use client'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'

interface HourData {
  hour: number
  orders: number
}

interface Props {
  data: HourData[]
}

function formatHour(h: number) {
  if (h === 0) return '12a'
  if (h < 12) return `${h}a`
  if (h === 12) return '12p'
  return `${h - 12}p`
}

export function HourlyChart({ data }: Props) {
  const isEmpty = data.every((d) => d.orders === 0)

  if (isEmpty) {
    return (
      <div className="flex h-[200px] items-center justify-center rounded-md border border-border bg-surface text-sm text-fg-muted">
        No order data for this period.
      </div>
    )
  }

  const displayData = data.map((d) => ({ ...d, hourLabel: formatHour(d.hour) }))

  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={displayData} margin={{ top: 4, right: 4, bottom: 0, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis
          dataKey="hourLabel"
          tick={{ fontSize: 10, fill: 'var(--color-fg-muted)' }}
          axisLine={false}
          tickLine={false}
          interval={2}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: 'var(--color-fg-muted)' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          cursor={{ fill: 'var(--color-accent-subtle)' }}
          contentStyle={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            fontSize: 12,
          }}
          formatter={(value) => [value ?? 0, 'Orders']}
          labelFormatter={(label) => `Hour: ${label}`}
          labelStyle={{ color: 'var(--color-fg)', marginBottom: 4 }}
        />
        {/* #78350F ≈ accent-muted brown — SVG fill attrs can't resolve CSS vars */}
        <Bar dataKey="orders" fill="#C9501C" radius={[3, 3, 0, 0]} maxBarSize={32} opacity={0.75} />
      </BarChart>
    </ResponsiveContainer>
  )
}
