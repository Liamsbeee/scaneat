'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations, useLocale } from 'next-intl'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ChevronDown } from 'lucide-react'

const schema = z.object({
  name:           z.string().min(1),
  default_locale: z.enum(['ar-MA', 'fr', 'en']),
})

type FormValues = z.infer<typeof schema>

const LOCALE_LABELS: Record<FormValues['default_locale'], string> = {
  'ar-MA': 'العربية',
  fr: 'Français',
  en: 'English',
}

const DEFAULT_LOCALE_KEYS: ReadonlyArray<FormValues['default_locale']> = ['ar-MA', 'fr', 'en']

export default function OnboardingPage() {
  const t = useTranslations('onboarding')
  const router = useRouter()
  const locale = useLocale()

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting }, setError } =
    useForm<FormValues>({
      resolver: zodResolver(schema),
      defaultValues: { default_locale: DEFAULT_LOCALE_KEYS.includes(locale as FormValues['default_locale']) ? locale as FormValues['default_locale'] : 'fr' },
    })

  const selectedLocale = watch('default_locale')

  async function onSubmit(values: FormValues) {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push(`/${locale}/sign-in`); return }

    const { error } = await supabase
      .from('restaurants')
      .insert({ ...values, owner_id: user.id })

    if (error) {
      setError('root', { message: error.message })
      return
    }

    router.push(`/${locale}/onboarding/menu`)
    router.refresh()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <span className="text-2xl font-bold tracking-tight text-fg">
            Scan<span className="text-accent">Eat</span>
          </span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t('title')}</CardTitle>
            <CardDescription>{t('subtitle')}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
              <FormField label={t('name')} error={errors.name?.message}>
                <Input placeholder={t('namePlaceholder')} {...register('name')} error={!!errors.name} />
              </FormField>

              <FormField label={t('defaultLocale')}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label={t('defaultLocale')}
                      className="flex h-11 w-full items-center justify-between rounded-xs border border-border bg-surface px-3 text-sm text-fg hover:border-border-strong transition-colors"
                    >
                      {LOCALE_LABELS[selectedLocale]}
                      <ChevronDown className="h-4 w-4 text-fg-muted" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent style={{ width: 'var(--radix-dropdown-menu-trigger-width)' }}>
                    {(Object.entries(LOCALE_LABELS) as [FormValues['default_locale'], string][]).map(([code, label]) => (
                      <DropdownMenuItem
                        key={code}
                        onClick={() => setValue('default_locale', code)}
                        className={code === selectedLocale ? 'bg-accent-subtle text-accent' : ''}
                      >
                        {label}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </FormField>

              {errors.root && <p className="text-sm text-danger">{errors.root.message}</p>}

              <Button type="submit" className="w-full mt-2" disabled={isSubmitting}>
                {isSubmitting ? '…' : t('submit')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
