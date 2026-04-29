import { z } from 'zod'

const localizedText = z.object({
  'ar-MA': z.string().optional(),
  fr:      z.string().optional(),
  en:      z.string().optional(),
}).refine(
  (v) => Object.values(v).some((s) => s && s.trim().length > 0),
  { message: 'At least one language required' },
)

export const categorySchema = z.object({
  name:      localizedText,
  is_active: z.boolean(),
})

export type CategoryValues = z.infer<typeof categorySchema>
