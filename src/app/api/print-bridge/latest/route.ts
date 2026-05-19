import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Update on each release. Until the installer is uploaded to Supabase
// Storage, this returns null and the dashboard download CTA shows
// "Bientôt disponible" instead.
const RELEASE: { version: string; url: string | null; sha256: string | null; published_at: string | null } = {
  version: '1.0.0',
  url: null,
  sha256: null,
  published_at: null,
}

export async function GET() {
  return NextResponse.json(RELEASE)
}
