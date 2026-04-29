import { z } from 'zod'

export const restaurantSettingsSchema = z.object({
  name:           z.string().min(1, 'Name is required').max(100),
  default_locale: z.enum(['ar-MA', 'fr', 'en']),
  currency:       z.string().min(2).max(8),
  theme_accent:   z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex like #C9501C').nullable().or(z.literal('')),
  logo_url:       z.string().url('Must be a valid URL').nullable().or(z.literal('')),
})

export type RestaurantSettingsValues = z.infer<typeof restaurantSettingsSchema>
