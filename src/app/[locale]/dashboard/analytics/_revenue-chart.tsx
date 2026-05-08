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

interface DayData {
  date: string
  revenue: number
  orders: number
}

interface Props {
  data: DayData[]
  currency: string
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('fr', { month: 'short', day: 'numeric' })
}

function formatCurrency(value: number, currency: string) {
  return `${value.toFixed(0)} ${currency}`
}

export function RevenueChart({ data, currency }: Props) {
  const isEmpty = data.every((d) => d.revenue === 0)

  if (isEmpty) {
    return (
      <div className="flex h-[260px] items-center justify-center rounded-md border border-border bg-surface text-sm text-fg-muted">
        No revenue data for this period.
      </div>
    )
  }

  const displayData = data.map((d) => ({ ...d, dateLabel: formatDate(d.date) }))

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={displayData} margin={{ top: 4, right: 4, bottom: 0, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
        <XAxis
          dataKey="dateLabel"
          tick={{ fontSize: 11, fill: 'var(--color-fg-muted)' }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fontSize: 11, fill: 'var(--color-fg-muted)' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v}`}
        />
        <Tooltip
          cursor={{ fill: 'var(--color-accent-subtle)' }}
          contentStyle={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            fontSize: 12,
          }}
          formatter={(value) => [formatCurrency(Number(value ?? 0), currency), 'Revenue']}
          labelStyle={{ color: 'var(--color-fg)', marginBottom: 4 }}
        />
        {/* #C9501C = var(--color-accent) — SVG fill attrs can't resolve CSS vars */}
        <Bar dataKey="revenue" fill="#C9501C" radius={[3, 3, 0, 0]} maxBarSize={40} />
      </BarChart>
    </ResponsiveContainer>
  )
}
