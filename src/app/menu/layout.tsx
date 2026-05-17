import { Inter, IBM_Plex_Sans_Arabic, Cormorant_Garamond } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import { DebugErrorBanner } from '@/components/shared/debug-error-banner'
import '../globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['arabic', 'latin'],
  variable: '--font-ibm-plex-arabic',
  display: 'swap',
})

const cormorant = Cormorant_Garamond({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

export default function MenuLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="fr"
      dir="ltr"
      className={`${inter.variable} ${ibmPlexSansArabic.variable} ${cormorant.variable}`}
      suppressHydrationWarning
    >
      <body className="bg-bg text-fg">
        <DebugErrorBanner />
        {children}
        <Toaster />
      </body>
    </html>
  )
}
