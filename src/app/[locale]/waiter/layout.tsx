import { redirect } from 'next/navigation'
import { getStaffContext } from '@/lib/staff-context'

export default async function WaiterLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()

  if (!ctx) redirect(`/${locale}/sign-in`)
  if (ctx.role === 'kitchen') redirect(`/${locale}/kitchen`)

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-4 py-3">
        <span className="text-lg font-bold text-fg">
          Scan<span className="text-accent">Eat</span>
        </span>
        <span className="text-sm text-fg-muted">{ctx.restaurantName}</span>
        <span className="rounded-full bg-success-subtle px-2 py-0.5 text-xs font-medium text-success">
          Service
        </span>
      </header>
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  )
}
