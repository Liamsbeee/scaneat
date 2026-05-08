import { redirect } from 'next/navigation'
import type { Metadata, Viewport } from 'next'
import { getStaffContext } from '@/lib/staff-context'

export const metadata: Metadata = {
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'ScanEat Kitchen',
  },
}

export const viewport: Viewport = {
  themeColor: '#C9501C',
}

export default async function KitchenLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const ctx = await getStaffContext()

  if (!ctx) redirect(`/${locale}/sign-in`)
  if (ctx.role === 'waiter') redirect(`/${locale}/waiter`)

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-4 py-3">
        <span className="text-lg font-bold text-fg">
          Scan<span className="text-accent">Eat</span>
        </span>
        <span className="text-sm text-fg-muted">{ctx.restaurantName}</span>
        <span className="rounded-full bg-accent-subtle px-2 py-0.5 text-xs font-medium text-accent">
          Kitchen
        </span>
      </header>
      <main className="flex-1 overflow-hidden">{children}</main>
    </div>
  )
}
