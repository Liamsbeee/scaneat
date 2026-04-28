import Link from 'next/link'
import { getLocale } from 'next-intl/server'
import { Button } from '@/components/ui/button'

export default async function LandingPage() {
  const locale = await getLocale()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg p-8 text-center">
      <h1 className="text-display font-bold text-fg text-balance">
        Scan<span className="text-accent">Eat</span>
      </h1>
      <p className="max-w-md text-lg text-fg-muted text-balance">
        QR restaurant ordering — scan, order, enjoy.
      </p>
      <div className="flex gap-3">
        <Button asChild variant="primary">
          <Link href={`/${locale}/sign-up`}>Get started</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href={`/${locale}/sign-in`}>Sign in</Link>
        </Button>
      </div>
    </div>
  )
}
