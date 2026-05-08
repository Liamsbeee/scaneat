interface TopItem {
  name: Record<string, string>
  qty: number
  revenue: number
}

interface Props {
  items: TopItem[]
  locale: string
  currency: string
}

function getItemName(name: Record<string, string>, locale: string): string {
  return name[locale] ?? name['fr'] ?? name['en'] ?? name['ar-MA'] ?? Object.values(name)[0] ?? 'Unknown'
}

export function TopItems({ items, locale, currency }: Props) {
  if (!items.length) {
    return (
      <p className="text-sm text-fg-muted">No items sold in this period.</p>
    )
  }

  const maxQty = Math.max(...items.map((i) => i.qty))

  return (
    <ol className="flex flex-col gap-3">
      {items.map((item, idx) => {
        const name = getItemName(item.name, locale)
        const pct = maxQty > 0 ? (item.qty / maxQty) * 100 : 0
        return (
          <li key={idx} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium text-fg">{name}</span>
              <span className="shrink-0 text-sm text-fg-muted">
                {item.qty}× · {item.revenue.toFixed(0)} {currency}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-border">
              <div
                className="h-1.5 rounded-full bg-accent"
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        )
      })}
    </ol>
  )
}
