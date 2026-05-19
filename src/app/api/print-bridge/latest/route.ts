import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 60

// Fetched from Supabase Storage at request-time so we can publish a new
// installer without redeploying the Next app. The file is a small JSON in
// the public `print-bridge-releases` bucket:
//
//   {
//     "version": "1.0.0",
//     "url": "https://rgehwmaqzcghufkbzgia.supabase.co/storage/v1/object/public/print-bridge-releases/scaneat-printer-bridge-setup-1.0.0.exe",
//     "sha256": "abc123...",
//     "published_at": "2026-05-19T18:00:00Z",
//     "notes": "Initial release"
//   }
//
// Until that file exists, we return null URLs and the dashboard shows
// "L'installateur arrive bientôt".

const PROJECT_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://rgehwmaqzcghufkbzgia.supabase.co'
const MANIFEST_URL = `${PROJECT_URL}/storage/v1/object/public/print-bridge-releases/latest.json`

type Manifest = {
  version: string
  url: string | null
  sha256: string | null
  published_at: string | null
  notes?: string | null
}

const FALLBACK: Manifest = {
  version: '0.0.0',
  url: null,
  sha256: null,
  published_at: null,
}

export async function GET() {
  try {
    const res = await fetch(MANIFEST_URL, { next: { revalidate: 60 } })
    if (!res.ok) return NextResponse.json(FALLBACK)
    const data = (await res.json()) as Partial<Manifest>
    return NextResponse.json({
      version: data.version ?? FALLBACK.version,
      url: data.url ?? null,
      sha256: data.sha256 ?? null,
      published_at: data.published_at ?? null,
      notes: data.notes ?? null,
    })
  } catch {
    return NextResponse.json(FALLBACK)
  }
}
