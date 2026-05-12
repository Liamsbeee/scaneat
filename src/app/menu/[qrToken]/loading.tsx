import { Skeleton } from '@/components/ui/skeleton'

export default function MenuLoading() {
  return (
    <div className="min-h-screen bg-bg">
      <div className="sticky top-0 z-30 border-b border-border bg-bg/85 px-5 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-6 w-32" />
          </div>
          <Skeleton className="h-7 w-20 rounded-full" />
        </div>
      </div>
      <div className="border-b border-border bg-bg/85 px-3 py-2.5">
        <div className="mx-auto flex max-w-md gap-1.5 overflow-hidden">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-8 w-20 shrink-0 rounded-full" />
          ))}
        </div>
      </div>
      <main className="mx-auto max-w-md space-y-10 px-5 py-6">
        {[0, 1].map((i) => (
          <section key={i}>
            <div className="mb-4 flex items-center gap-3">
              <Skeleton className="h-6 w-32" />
              <div className="h-px flex-1 bg-border" />
            </div>
            <div className="grid gap-4">
              {[0, 1].map((j) => (
                <div key={j} className="overflow-hidden rounded-lg border border-border bg-surface">
                  <Skeleton className="aspect-[4/3] w-full rounded-none" />
                  <div className="space-y-2 p-4">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  )
}
