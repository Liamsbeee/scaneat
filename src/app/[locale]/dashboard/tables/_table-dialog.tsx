'use client'

import { useEffect, useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { tableSchema, type TableValues } from '@/lib/validations/table'
import { createTable, updateTable } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { FormField } from '@/components/shared/form-field'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'

interface Props {
  restaurantId: string
  suggestedNumber: number
  table?: { id: string; table_number: number; label: string | null; is_active: boolean }
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function TableDialog({
  restaurantId, suggestedNumber, table, trigger, open: openProp, onOpenChange,
}: Props) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = openProp ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen
  const [pending, startTransition] = useTransition()

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<TableValues>({
    resolver: zodResolver(tableSchema),
    defaultValues: {
      table_number: table?.table_number ?? suggestedNumber,
      label:        table?.label ?? '',
      is_active:    table?.is_active ?? true,
    },
  })

  useEffect(() => {
    if (open && table) {
      reset({ table_number: table.table_number, label: table.label ?? '', is_active: table.is_active })
    } else if (open && !table) {
      reset({ table_number: suggestedNumber, label: '', is_active: true })
    }
  }, [open, table, suggestedNumber, reset])

  const isActive = watch('is_active')

  function onSubmit(values: TableValues) {
    startTransition(async () => {
      const result = table
        ? await updateTable(table.id, values)
        : await createTable(restaurantId, values)
      if (result.error) {
        toast.error(result.error)
        return
      }
      toast.success(table ? 'Table updated' : 'Table created')
      setOpen(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{table ? 'Edit table' : 'New table'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <FormField label="Table number" error={errors.table_number?.message}>
            <Input type="number" min={1} max={9999} {...register('table_number', { valueAsNumber: true })} error={!!errors.table_number} />
          </FormField>
          <FormField label="Label" hint="Optional. e.g. Terrace, Window seat" error={errors.label?.message}>
            <Input {...register('label')} placeholder="Terrace" error={!!errors.label} />
          </FormField>
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-fg">Active (QR code works)</span>
            <Switch checked={isActive} onCheckedChange={(v) => setValue('is_active', v)} />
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
