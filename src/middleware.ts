import createMiddleware from 'next-intl/middleware'
import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'
import { routing } from './i18n/routing'
import type { Database } from '@/types/database'

const handleI18nRouting = createMiddleware(routing)

export async function middleware(request: NextRequest) {
  const i18nResponse = handleI18nRouting(request)
  return refreshSupabaseSession(request, i18nResponse)
}

async function refreshSupabaseSession(
  request: NextRequest,
  response: NextResponse,
): Promise<NextResponse> {
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // CRITICAL: must call getUser() to trigger token refresh
  // No code between createServerClient and this call
  await supabase.auth.getUser()

  return response
}

export const config = {
  matcher: '/((?!api|trpc|menu|_next|_vercel|.*\\..*).*)',
}
