export default function OrdersLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="h-7 w-24 rounded bg-surface" />
          <div className="h-4 w-52 rounded bg-surface" />
        </div>
        <div className="h-9 w-80 rounded bg-surface" />
      </div>
      <div className="h-72 rounded-lg bg-surface" />
    </div>
  )
}
