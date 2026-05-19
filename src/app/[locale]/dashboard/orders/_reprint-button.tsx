'use client'

import { useEffect, useState, useTransition } from 'react'
import { Printer } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { reprintOrder } from '../printers/actions'

type Bridge = { id: string; name: string; status: string; role: string }

export function ReprintButton({ orderId }: { orderId: string }) {
  const [bridges, setBridges] = useState<Bridge[]>([])
  const [loaded, setLoaded] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('print_bridges')
      .select('id, name, status, role')
      .neq('status', 'revoked')
      .then(({ data }) => {
        setBridges(data ?? [])
        setLoaded(true)
      })
  }, [])

  if (!loaded || bridges.length === 0) return null

  if (bridges.length === 1) {
    const b = bridges[0]
    return (
      <Button
        size="sm"
        variant="ghost"
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            const r = await reprintOrder(b.id, orderId)
            if ('error' in r) toast.error(r.error ?? 'Erreur')
            else toast.success(r.delivered > 0 ? 'Réimpression envoyée' : 'Imprimante hors ligne')
          })
        }}
      >
        <Printer className="h-3.5 w-3.5" /> Réimprimer
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost">
          <Printer className="h-3.5 w-3.5" /> Réimprimer
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {bridges.map((b) => (
          <DropdownMenuItem
            key={b.id}
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                const r = await reprintOrder(b.id, orderId)
                if ('error' in r) toast.error(r.error ?? 'Erreur')
                else toast.success(r.delivered > 0 ? 'Envoyé' : 'Hors ligne')
              })
            }}
          >
            {b.name} <span className="ms-2 text-xs text-fg-muted">({b.role})</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
