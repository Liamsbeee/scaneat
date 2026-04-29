'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { SortableList } from '@/components/shared/sortable-list'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { CategoryDialog } from './_category-dialog'
import { reorderCategories, deleteCategory } from './actions'

type LocaleCode = 'ar-MA' | 'fr' | 'en'

type Category = {
  id: string
  name: Record<string, string>
  is_active: boolean
  display_order: number
}

interface Props {
  restaurantId: string
  defaultLocale: LocaleCode
  locale: string
  initialCategories: Category[]
}

export function CategoriesBoard({ restaurantId, defaultLocale, locale, initialCategories }: Props) {
  const [categories, setCategories] = useState(initialCategories)
  const [, startTransition] = useTransition()
  const [editing, setEditing] = useState<Category | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)

  function handleReorder(next: Category[]) {
    setCategories(next)
    startTransition(async () => {
      const result = await reorderCategories(restaurantId, next.map((c) => c.id))
      if (result.error) {
        toast.error('Failed to reorder')
        setCategories(initialCategories)
      }
    })
  }

  function categoryLabel(c: Category) {
    return c.name[defaultLocale] || Object.values(c.name).find((v) => v && v.trim()) || 'Untitled'
  }

  if (!categories.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-fg-muted">
          No categories yet. Click &quot;New category&quot; to get started.
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <SortableList items={categories} onReorder={handleReorder}>
        {(category) => (
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <Link
                href={`/${locale}/dashboard/menu/${category.id}`}
                className="flex-1 font-medium text-fg transition-colors hover:text-accent"
              >
                {categoryLabel(category)}
              </Link>
              {!category.is_active && <Badge variant="default">Hidden</Badge>}
              <Button variant="ghost" size="sm" onClick={() => setEditing(category)} aria-label="Edit">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setDeleting(category)} aria-label="Delete">
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}
      </SortableList>

      {editing && (
        <CategoryDialog
          restaurantId={restaurantId}
          defaultLocale={defaultLocale}
          category={editing}
          open={true}
          onOpenChange={(o) => !o && setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this category?"
        description="Items in this category will become uncategorized but will not be deleted."
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleting) return
          const result = await deleteCategory(deleting.id, restaurantId)
          if (result.error) {
            toast.error(result.error)
          } else {
            toast.success('Category deleted')
            setCategories((curr) => curr.filter((c) => c.id !== deleting.id))
          }
        }}
      />
    </>
  )
}
