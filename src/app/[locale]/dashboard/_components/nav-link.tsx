'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  href: string
  icon: LucideIcon
  label: string
}

export function NavLink({ href, icon: Icon, label }: Props) {
  const pathname = usePathname()
  // Exact match for the /dashboard root, prefix match for sub-routes
  const isRoot = href.endsWith('/dashboard')
  const active = isRoot
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm font-medium transition-colors',
        active ? 'bg-accent-subtle text-accent' : 'text-fg-muted hover:bg-fg/5 hover:text-fg',
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={1.75} />
      {label}
    </Link>
  )
}
