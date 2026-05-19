import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/admin'
import { authenticateBridge } from '../_lib/token'
import type { TablesUpdate, Json } from '@/types/database'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const Schema = z.object({
  app_version: z.string().trim().max(40).optional(),
  printer_connected: z.boolean().optional(),
  recent_logs: z
    .array(
      z.object({
        ts: z.string().datetime().optional(),
        level: z.enum(['info', 'warn', 'error']).optional(),
        msg: z.string().max(500),
      }),
    )
    .max(50)
    .optional(),
})

export async function POST(req: Request) {
  const bridge = await authenticateBridge(req)
  if (!bridge) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: unknown = {}
  try { body = await req.json() } catch { /* allow empty body */ }
  const parsed = Schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'invalid_body' }, { status: 400 })

  const admin = createAdminClient()
  const patch: TablesUpdate<'print_bridges'> = {
    last_seen_at: new Date().toISOString(),
    status: 'online',
  }
  if (parsed.data.app_version) patch.app_version = parsed.data.app_version
  if (parsed.data.recent_logs && parsed.data.recent_logs.length > 0) {
    // Append, keep last 200 entries on the bridge row
    const { data: cur } = await admin
      .from('print_bridges')
      .select('recent_logs_json')
      .eq('id', bridge.id)
      .maybeSingle()
    const existing: Json[] = Array.isArray(cur?.recent_logs_json) ? (cur!.recent_logs_json as Json[]) : []
    const merged: Json[] = [...existing, ...(parsed.data.recent_logs as unknown as Json[])].slice(-200)
    patch.recent_logs_json = merged
  }
  await admin.from('print_bridges').update(patch).eq('id', bridge.id)
  return NextResponse.json({ ok: true })
}
