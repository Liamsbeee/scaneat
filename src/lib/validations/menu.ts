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

const localizedTextOptional = z.object({
  'ar-MA': z.string().optional(),
  fr:      z.string().optional(),
  en:      z.string().optional(),
})

export const itemSchema = z.object({
  name:         localizedText,
  description:  localizedTextOptional,
  price:        z.number().min(0),
  image_url:    z.string().url().nullable().or(z.literal('')),
  image_path:   z.string().nullable().or(z.literal('')),
  is_available: z.boolean(),
})

export type ItemValues = z.infer<typeof itemSchema>
