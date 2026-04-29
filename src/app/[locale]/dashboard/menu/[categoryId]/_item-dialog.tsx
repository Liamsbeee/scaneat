'use client'

import { useEffect, useState, useTransition } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { itemSchema, type ItemValues } from '@/lib/validations/menu'
import { createItem, updateItem } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { FormField } from '@/components/shared/form-field'
import { LocaleTabs } from '@/components/shared/locale-tabs'
import { ImageUpload } from '@/components/shared/image-upload'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'

type LocaleCode = 'ar-MA' | 'fr' | 'en'

interface Props {
  categoryId: string
  restaurantId: string
  defaultLocale: LocaleCode
  currency: string
  item?: {
    id: string
    name: Record<string, string>
    description: Record<string, string>
    price: number
    image_url: string | null
    is_available: boolean
  }
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ItemDialog({
  categoryId, restaurantId, defaultLocale, currency, item, trigger, open: openProp, onOpenChange,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const [pending, startTransition] = useTransition()

  const { control, register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ItemValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: (item?.name as ItemValues['name']) ?? {},
      description: (item?.description as ItemValues['description']) ?? {},
      price: item?.price ?? 0,
      image_url: item?.image_url ?? '',
      image_path: '',
      is_available: item?.is_available ?? true,
    },
  })

  useEffect(() => {
    if (open && item) {
      reset({
        name: item.name as ItemValues['name'],
        description: item.description as ItemValues['description'],
        price: item.price,
        image_url: item.image_url ?? '',
        image_path: '',
        is_available: item.is_available,
      })
    } else if (open && !item) {
      reset({ name: {}, description: {}, price: 0, image_url: '', image_path: '', is_available: true })
    }
  }, [open, item, reset])

  const imageUrl = watch('image_url')
  const imagePath = watch('image_path')
  const isAvailable = watch('is_available')

  function onSubmit(values: ItemValues) {
    startTransition(async () => {
      const result = item
        ? await updateItem(item.id, values)
        : await createItem(categoryId, values)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(item ? 'Item updated' : 'Item created')
      setOpen(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? 'Edit item' : 'New item'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <FormField label="Name" error={(errors.name as { message?: string } | undefined)?.message}>
                <LocaleTabs
                  value={field.value}
                  onChange={field.onChange}
                  defaultLocale={defaultLocale}
                  renderInput={({ dir, value, onChange }) => (
                    <Input dir={dir} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Item name" />
                  )}
                />
              </FormField>
            )}
          />

          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <FormField label="Description" hint="Optional. Show ingredients, pairing notes, allergens.">
                <LocaleTabs
                  value={field.value ?? {}}
                  onChange={field.onChange}
                  defaultLocale={defaultLocale}
                  renderInput={({ dir, value, onChange }) => (
                    <Textarea dir={dir} value={value} onChange={(e) => onChange(e.target.value)} rows={3} placeholder="Description" />
                  )}
                />
              </FormField>
            )}
          />

          <FormField label={`Price (${currency})`} error={errors.price?.message}>
            <Input
              type="number"
              step="0.01"
              min="0"
              {...register('price', { valueAsNumber: true })}
              error={!!errors.price}
            />
          </FormField>

          <FormField label="Image" hint="Square images work best. Up to 5 MB.">
            <ImageUpload
              restaurantId={restaurantId}
              value={imageUrl || null}
              path={imagePath || null}
              onChange={(url, path) => {
                setValue('image_url', url ?? '')
                setValue('image_path', path ?? '')
              }}
            />
          </FormField>

          <label className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-fg">Available on the menu</span>
            <Switch
              checked={isAvailable}
              onCheckedChange={(v) => setValue('is_available', v)}
            />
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
