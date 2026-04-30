import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Printer } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { qrSvg, menuUrlForToken } from '@/lib/qr'
import { Button } from '@/components/ui/button'

export default async function PrintQrSheetPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const supabase = await createClient()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()
  if (!restaurant) redirect(`/${locale}/onboarding`)

  const { data: tables } = await supabase
    .from('tables')
    .select('id, table_number, qr_token, label')
    .eq('restaurant_id', restaurant.id)
    .eq('is_active', true)
    .order('table_number')

  const cards = await Promise.all(
    (tables ?? []).map(async (t) => ({
      ...t,
      svg: await qrSvg(menuUrlForToken(t.qr_token), 280),
      url: menuUrlForToken(t.qr_token),
    }))
  )

  return (
    <>
      {/* Hide sidebar + page chrome when printing */}
      <style>{`
        @media print {
          aside, .no-print { display: none !important; }
          main { padding: 0 !important; max-width: none !important; }
          body, html { background: #fff !important; }
        }
      `}</style>

      <div className="no-print mb-6 flex items-center justify-between gap-4">
        <Link
          href={`/${locale}/dashboard/tables`}
          className="inline-flex items-center gap-1 text-sm text-fg-muted transition-colors hover:text-fg"
        >
          <ChevronLeft className="h-4 w-4" /> Back to tables
        </Link>
        <Button asChild>
          <a href="javascript:window.print()">
            <Printer className="h-4 w-4" /> Print
          </a>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 print:grid-cols-2">
        {cards.map((c) => (
          <div
            key={c.id}
            className="flex flex-col items-center gap-2 break-inside-avoid rounded-md border border-border bg-surface p-6 text-center print:border-fg/30"
          >
            <p className="text-sm text-fg-muted">{restaurant.name}</p>
            <p className="text-3xl font-semibold tracking-tight text-fg nums">
              Table {c.table_number}
            </p>
            {c.label && <p className="text-sm text-fg-muted">{c.label}</p>}
            <div className="my-2" dangerouslySetInnerHTML={{ __html: c.svg }} />
            <p className="text-xs text-fg-subtle">{c.url}</p>
          </div>
        ))}
        {!cards.length && (
          <p className="col-span-full text-center text-fg-muted">No active tables to print.</p>
        )}
      </div>
    </>
  )
}
