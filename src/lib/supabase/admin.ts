import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/** Service-role client used by platform-admin pages and server actions to read
 *  and mutate any restaurant's data. Callers MUST verify the request is from a
 *  platform admin (either via the `/admin` layout guard or via an
 *  `is_platform_admin()` check inside the server action) before invoking this
 *  helper — there is no per-row RLS protection once this client is used. */
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}
