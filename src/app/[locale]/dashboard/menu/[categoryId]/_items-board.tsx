'use client'

import { useState, useTransition } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SortableList } from '@/components/shared/sortable-list'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { ItemDialog } from './_item-dialog'
import { reorderItems, deleteItem } from './actions'
import { formatPrice } from '@/lib/utils'

type LocaleCode = 'ar-MA' | 'fr' | 'en'

type Item = {
  id: string
  name: Record<string, string>
  description: Record<string, string>
  price: number
  image_url: string | null
  is_available: boolean
}

interface Props {
  categoryId: string
  restaurantId: string
  defaultLocale: LocaleCode
  currency: string
  initialItems: Item[]
}

export function ItemsBoard({ categoryId, restaurantId, defaultLocale, currency, initialItems }: Props) {
  const [items, setItems] = useState(initialItems)
  const [, startTransition] = useTransition()
  const [editing, setEditing] = useState<Item | null>(null)
  const [deleting, setDeleting] = useState<Item | null>(null)

  function handleReorder(next: Item[]) {
    setItems(next)
    startTransition(async () => {
      const result = await reorderItems(categoryId, next.map((i) => i.id))
      if (result.error) {
        toast.error('Failed to reorder')
        setItems(initialItems)
      }
    })
  }

  function itemLabel(i: Item) {
    return i.name[defaultLocale] || Object.values(i.name).find((v) => v && v.trim()) || 'Untitled'
  }

  if (!items.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-fg-muted">
          No items yet. Click &quot;New item&quot; to add one.
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <SortableList items={items} onReorder={handleReorder}>
        {(item) => (
          <Card>
            <CardContent className="flex items-center gap-3 p-3">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xs bg-fg/5">
                {item.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image_url} alt="" className="h-full w-full object-cover" />
                ) : null}
              </div>
              <div className="flex-1 min-w-0">
                <p className="truncate font-medium text-fg">{itemLabel(item)}</p>
                <p className="text-sm text-fg-muted nums">{formatPrice(item.price, currency)}</p>
              </div>
              {!item.is_available && <Badge variant="default">Hidden</Badge>}
              <Button variant="ghost" size="sm" onClick={() => setEditing(item)} aria-label="Edit">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDeleting(item)} aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}
      </SortableList>

      {editing && (
        <ItemDialog
          categoryId={categoryId}
          restaurantId={restaurantId}
          defaultLocale={defaultLocale}
          currency={currency}
          item={editing}
          open={true}
          onOpenChange={(o) => !o && setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this item?"
        description="This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleting) return
          const result = await deleteItem(deleting.id)
          if (result.error) {
            toast.error(result.error)
          } else {
            toast.success('Item deleted')
            setItems((curr) => curr.filter((i) => i.id !== deleting.id))
          }
        }}
      />
    </>
  )
}
