'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/shared/theme-toggle'
import { LocaleSwitcher } from '@/components/shared/locale-switcher'

interface Props {
  email: string
  locale: string
}

export function UserMenu({ email, locale }: Props) {
  const router = useRouter()
  async function signOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push(`/${locale}/sign-in`)
    router.refresh()
  }
  return (
    <div className="flex flex-col gap-2 border-t border-border p-3">
      <p className="truncate px-1 text-xs text-fg-muted">{email}</p>
      <div className="flex items-center justify-between gap-1">
        <div className="flex gap-1">
          <ThemeToggle />
          <LocaleSwitcher />
        </div>
        <Button variant="ghost" size="sm" onClick={signOut} aria-label="Sign out">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
