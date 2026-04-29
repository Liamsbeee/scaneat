'use client'

import { useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { restaurantSettingsSchema, type RestaurantSettingsValues } from '@/lib/validations/restaurant'
import { updateRestaurant } from './actions'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'

interface Props {
  restaurant: {
    id: string
    name: string
    default_locale: 'ar-MA' | 'fr' | 'en'
    currency: string
    theme_accent: string | null
    logo_url: string | null
  }
}

export function SettingsForm({ restaurant }: Props) {
  const [pending, startTransition] = useTransition()

  const { register, handleSubmit, formState: { errors } } = useForm<RestaurantSettingsValues>({
    resolver: zodResolver(restaurantSettingsSchema),
    defaultValues: {
      name: restaurant.name,
      default_locale: restaurant.default_locale,
      currency: restaurant.currency,
      theme_accent: restaurant.theme_accent ?? '',
      logo_url: restaurant.logo_url ?? '',
    },
  })

  function onSubmit(values: RestaurantSettingsValues) {
    startTransition(async () => {
      const result = await updateRestaurant(restaurant.id, values)
      if (result.error) toast.error(result.error)
      else toast.success('Settings saved')
    })
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="grid max-w-md gap-4" noValidate>
          <FormField label="Restaurant name" error={errors.name?.message}>
            <Input {...register('name')} error={!!errors.name} />
          </FormField>

          <FormField label="Default menu language" error={errors.default_locale?.message}>
            <select
              {...register('default_locale')}
              className="flex h-11 w-full rounded-xs border border-border bg-surface px-3 text-sm text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <option value="ar-MA">العربية</option>
              <option value="fr">Français</option>
              <option value="en">English</option>
            </select>
          </FormField>

          <FormField label="Currency" hint="ISO 4217 code, e.g. MAD" error={errors.currency?.message}>
            <Input {...register('currency')} error={!!errors.currency} />
          </FormField>

          <FormField label="Theme accent (hex)" hint="Override the default terracotta — e.g. #C9501C" error={errors.theme_accent?.message}>
            <Input {...register('theme_accent')} placeholder="#C9501C" error={!!errors.theme_accent} />
          </FormField>

          <FormField label="Logo URL" hint="Public URL of your logo. Direct upload arrives in a later phase." error={errors.logo_url?.message}>
            <Input {...register('logo_url')} type="url" error={!!errors.logo_url} />
          </FormField>

          <div>
            <Button type="submit" disabled={pending}>
              {pending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
