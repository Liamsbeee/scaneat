import { createHash, randomBytes } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function generateToken(): string {
  return 'pbr_' + randomBytes(32).toString('base64url')
}

export type AuthedBridge = {
  id: string
  restaurant_id: string
  role: string
  name: string
  settings_json: Record<string, unknown>
  status: string
  last_printed_order_id: string | null
}

export async function authenticateBridge(req: Request): Promise<AuthedBridge | null> {
  const auth = req.headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) return null
  const token = auth.slice(7).trim()
  if (!token.startsWith('pbr_') || token.length < 16) return null
  const admin = createAdminClient()
  const { data } = await admin
    .from('print_bridges')
    .select('id, restaurant_id, role, name, settings_json, status, last_printed_order_id')
    .eq('token_hash', hashToken(token))
    .maybeSingle()
  if (!data || data.status === 'revoked') return null
  return data as AuthedBridge
}
