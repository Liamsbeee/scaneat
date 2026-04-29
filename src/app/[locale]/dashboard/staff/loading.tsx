import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export default function StaffLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-24" />
      </div>
      <Card className="overflow-hidden">
        <div className="space-y-px">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="ms-auto h-5 w-16" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
