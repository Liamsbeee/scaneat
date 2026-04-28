import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'ScanEat', template: '%s | ScanEat' },
  description: 'QR restaurant ordering — scan, order, enjoy.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}
