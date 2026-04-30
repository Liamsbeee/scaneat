'use client'

import { useState } from 'react'
import { QrCode as QrIcon, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { TableDialog } from './_table-dialog'
import { QrPreview } from './_qr-preview'
import { deleteTable } from './actions'

type Table = {
  id: string
  table_number: number
  qr_token: string
  label: string | null
  is_active: boolean
  current_status: string
}

interface Props {
  restaurantId: string
  suggestedNumber: number
  tables: Table[]
}

export function TableList({ restaurantId, suggestedNumber, tables }: Props) {
  const [editing, setEditing] = useState<Table | null>(null)
  const [deleting, setDeleting] = useState<Table | null>(null)
  const [previewing, setPreviewing] = useState<Table | null>(null)

  if (!tables.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-fg-muted">
          No tables yet. Click &quot;New table&quot; to create the first one.
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((t) => (
          <Card key={t.id}>
            <CardContent className="flex flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-3xl font-semibold tracking-tight text-fg nums">
                    Table {t.table_number}
                  </p>
                  {t.label && <p className="mt-1 text-sm text-fg-muted">{t.label}</p>}
                </div>
                {!t.is_active && <Badge variant="default">Hidden</Badge>}
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setPreviewing(t)} className="flex-1">
                  <QrIcon className="h-4 w-4" /> View QR
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setEditing(t)} aria-label="Edit">
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleting(t)} aria-label="Delete">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <TableDialog
          restaurantId={restaurantId}
          suggestedNumber={suggestedNumber}
          table={editing}
          open={true}
          onOpenChange={(o) => !o && setEditing(null)}
        />
      )}

      {previewing && (
        <QrPreview
          open={true}
          onOpenChange={(o) => !o && setPreviewing(null)}
          tableNumber={previewing.table_number}
          label={previewing.label}
          qrToken={previewing.qr_token}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this table?"
        description="The QR code will stop working immediately. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleting) return
          const result = await deleteTable(deleting.id)
          if (result.error) toast.error(result.error)
          else toast.success('Table deleted')
        }}
      />
    </>
  )
}
