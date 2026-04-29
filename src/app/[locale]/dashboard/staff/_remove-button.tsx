'use client'

import { useState, useTransition } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { removeMember, cancelInvite } from './actions'

interface Props {
  kind: 'member' | 'invite'
  id: string
}

export function RemoveButton({ kind, id }: Props) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()

  function onConfirm() {
    return new Promise<void>((resolve) => {
      startTransition(async () => {
        const result = kind === 'member' ? await removeMember(id) : await cancelInvite(id)
        if (result.error) toast.error(result.error)
        else toast.success(kind === 'member' ? 'Member removed' : 'Invite cancelled')
        resolve()
      })
    })
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} disabled={pending} aria-label="Remove">
        <Trash2 className="h-4 w-4 text-fg-muted" />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={kind === 'member' ? 'Remove this member?' : 'Cancel this invite?'}
        description="This action cannot be undone."
        confirmLabel={kind === 'member' ? 'Remove' : 'Cancel invite'}
        onConfirm={onConfirm}
        destructive
      />
    </>
  )
}
