import { Skeleton } from '@/components/ui/skeleton'

export default function MenuLoading() {
  return (
    <div className="min-h-screen bg-bg">
      <div className="border-b border-border bg-surface px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-7 w-20" />
        </div>
      </div>
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-4">
        {[0, 1].map((i) => (
          <section key={i} className="space-y-3">
            <Skeleton className="h-6 w-40" />
            {[0, 1, 2].map((j) => (
              <div key={j} className="flex gap-3 rounded-md border border-border bg-surface p-3">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
                <Skeleton className="h-20 w-20 rounded-xs" />
              </div>
            ))}
          </section>
        ))}
      </main>
    </div>
  )
}
