import { z } from 'zod'

export const tableSchema = z.object({
  table_number: z.number().int().min(1).max(9999),
  label:        z.string().max(40).nullable().or(z.literal('')),
  is_active:    z.boolean(),
})

export type TableValues = z.infer<typeof tableSchema>
