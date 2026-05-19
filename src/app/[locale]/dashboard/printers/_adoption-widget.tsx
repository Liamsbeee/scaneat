import { Printer, Activity } from 'lucide-react'

interface Bridge {
  id: string
  status: string
  prints_30d: number
  prints_total: number
}

export function AdoptionWidget({ bridges }: { bridges: Bridge[] }) {
  const online = bridges.filter((b) => b.status === 'online').length
  const total = bridges.length
  const prints30d = bridges.reduce((sum, b) => sum + (b.prints_30d ?? 0), 0)
  const printsTotal = bridges.reduce((sum, b) => sum + (b.prints_total ?? 0), 0)

  if (total === 0) return null

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Imprimantes</p>
          <Printer className="h-4 w-4 text-fg-muted" />
        </div>
        <p className="mt-2 text-2xl font-semibold text-fg nums">{online} <span className="text-sm font-normal text-fg-muted">/ {total} en ligne</span></p>
      </div>
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Tickets ce mois</p>
          <Activity className="h-4 w-4 text-accent" />
        </div>
        <p className="mt-2 text-2xl font-semibold text-fg nums">{prints30d.toLocaleString('fr-FR')}</p>
      </div>
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Total tickets</p>
          <Activity className="h-4 w-4 text-fg-muted" />
        </div>
        <p className="mt-2 text-2xl font-semibold text-fg nums">{printsTotal.toLocaleString('fr-FR')}</p>
      </div>
    </div>
  )
}
