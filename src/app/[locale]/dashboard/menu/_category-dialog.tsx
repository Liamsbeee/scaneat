'use client'

import { useEffect, useState, useTransition } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { categorySchema, type CategoryValues } from '@/lib/validations/menu'
import { createCategory, updateCategory } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { LocaleTabs } from '@/components/shared/locale-tabs'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'

type LocaleCode = 'ar-MA' | 'fr' | 'en'

interface Props {
  restaurantId: string
  defaultLocale: LocaleCode
  category?: { id: string; name: Record<string, string>; is_active: boolean }
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function CategoryDialog({
  restaurantId,
  defaultLocale,
  category,
  trigger,
  open: openProp,
  onOpenChange,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const [pending, startTransition] = useTransition()

  const { control, handleSubmit, register, reset, formState: { errors } } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: (category?.name as CategoryValues['name']) ?? {},
      is_active: category?.is_active ?? true,
    },
  })

  useEffect(() => {
    if (open && category) {
      reset({ name: category.name as CategoryValues['name'], is_active: category.is_active })
    } else if (open && !category) {
      reset({ name: {}, is_active: true })
    }
  }, [open, category, reset])

  function onSubmit(values: CategoryValues) {
    startTransition(async () => {
      const result = category
        ? await updateCategory(category.id, restaurantId, values)
        : await createCategory(restaurantId, values)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(category ? 'Category updated' : 'Category created')
      setOpen(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <LocaleTabs
                value={field.value}
                onChange={field.onChange}
                defaultLocale={defaultLocale}
                renderInput={({ dir, value, onChange }) => (
                  <Input
                    dir={dir}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder="Category name"
                  />
                )}
              />
            )}
          />
          {errors.name && <p className="text-sm text-danger">{(errors.name as { message?: string }).message}</p>}
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('is_active')} className="h-4 w-4 accent-accent" />
            <span className="text-sm text-fg">Visible on the menu</span>
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
