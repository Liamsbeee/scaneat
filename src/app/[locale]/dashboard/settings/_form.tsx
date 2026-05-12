'use client'

import { useTransition } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { Check, Globe } from 'lucide-react'
import { toast } from 'sonner'
import { restaurantSettingsSchema, type RestaurantSettingsValues } from '@/lib/validations/restaurant'
import { updateRestaurant } from './actions'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'
import { ImageUpload } from '@/components/shared/image-upload'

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

const LOCALE_OPTIONS: { value: 'ar-MA' | 'fr' | 'en'; label: string }[] = [
  { value: 'ar-MA', label: 'العربية' },
  { value: 'fr',    label: 'Français' },
  { value: 'en',    label: 'English' },
]

/** Curated accent palette. First entry is the platform default (terracotta);
 *  remaining are tasteful brand-appropriate options for restaurants. Owners
 *  can still type a custom hex into the input underneath. */
const ACCENT_PRESETS = [
  { hex: '#C9501C', name: 'Terracotta' },
  { hex: '#D97706', name: 'Amber' },
  { hex: '#65713D', name: 'Olive' },
  { hex: '#0F4C5C', name: 'Teal' },
  { hex: '#1E40AF', name: 'Royal blue' },
  { hex: '#8B1E3F', name: 'Wine' },
  { hex: '#2D5A2D', name: 'Forest' },
  { hex: '#6B4423', name: 'Mocha' },
] as const

export function SettingsForm({ restaurant }: Props) {
  const t = useTranslations('dashboard.settings')
  const [pending, startTransition] = useTransition()

  const {
    register,
    handleSubmit,
    watch,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<RestaurantSettingsValues>({
    resolver: zodResolver(restaurantSettingsSchema),
    defaultValues: {
      name:           restaurant.name,
      default_locale: restaurant.default_locale,
      currency:       restaurant.currency,
      theme_accent:   restaurant.theme_accent ?? '',
      logo_url:       restaurant.logo_url ?? '',
    },
  })

  // Watch values for the live preview
  const watchedName    = watch('name')
  const watchedLogoUrl = watch('logo_url')
  const watchedLocale  = watch('default_locale')
  const watchedAccent  = watch('theme_accent')

  function onSubmit(values: RestaurantSettingsValues) {
    startTransition(async () => {
      const result = await updateRestaurant(restaurant.id, values)
      if (result.error) toast.error(result.error)
      else toast.success(t('saved'))
    })
  }

  const previewIsRTL = watchedLocale === 'ar-MA'
  const accentStyle = watchedAccent && /^#[0-9a-fA-F]{6}$/.test(watchedAccent)
    ? { color: watchedAccent, borderColor: watchedAccent }
    : undefined

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Brand */}
        <Card>
          <CardContent className="space-y-5 p-6">
            <div>
              <h2 className="text-base font-semibold text-fg">{t('brand')}</h2>
              <p className="mt-0.5 text-sm text-fg-muted">{t('brandHint')}</p>
            </div>

            <FormField label={t('logo')} hint={t('logoHint')}>
              <Controller
                name="logo_url"
                control={control}
                render={({ field }) => (
                  <ImageUpload
                    restaurantId={restaurant.id}
                    value={field.value || null}
                    path={null}
                    onChange={(url) => field.onChange(url ?? '')}
                    className="h-28 w-28 rounded-full"
                  />
                )}
              />
            </FormField>

            <FormField label={t('restaurantName')} error={errors.name?.message}>
              <Input {...register('name')} error={!!errors.name} />
            </FormField>
          </CardContent>
        </Card>

        {/* Localization */}
        <Card>
          <CardContent className="space-y-5 p-6">
            <div>
              <h2 className="text-base font-semibold text-fg">{t('localization')}</h2>
              <p className="mt-0.5 text-sm text-fg-muted">{t('localizationHint')}</p>
            </div>

            <FormField label={t('menuLanguage')} error={errors.default_locale?.message}>
              <div className="grid grid-cols-3 gap-2">
                {LOCALE_OPTIONS.map((opt) => {
                  const isActive = watchedLocale === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setValue('default_locale', opt.value, { shouldDirty: true })}
                      className={`flex h-11 items-center justify-center rounded-xs border text-sm font-medium transition-colors ${
                        isActive
                          ? 'border-accent bg-accent-subtle text-accent'
                          : 'border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg'
                      }`}
                      dir={opt.value === 'ar-MA' ? 'rtl' : 'ltr'}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </FormField>

            <FormField label={t('currency')} hint={t('currencyHint')} error={errors.currency?.message}>
              <Input {...register('currency')} error={!!errors.currency} className="max-w-[10rem]" />
            </FormField>
          </CardContent>
        </Card>

        {/* Theme */}
        <Card>
          <CardContent className="space-y-5 p-6">
            <div>
              <h2 className="text-base font-semibold text-fg">{t('themeTitle')}</h2>
              <p className="mt-0.5 text-sm text-fg-muted">{t('themeHint')}</p>
            </div>

            <FormField label={t('themePresets')}>
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Default / reset chip */}
                <button
                  type="button"
                  onClick={() => setValue('theme_accent', '', { shouldDirty: true })}
                  title={t('themeReset')}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed transition-all ${
                    !watchedAccent
                      ? 'border-fg ring-2 ring-fg ring-offset-2 ring-offset-surface'
                      : 'border-border hover:border-border-strong'
                  }`}
                  aria-label={t('themeReset')}
                  aria-pressed={!watchedAccent}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                    {t('themeReset').slice(0, 1)}
                  </span>
                </button>

                {ACCENT_PRESETS.map((preset) => {
                  const isActive =
                    watchedAccent?.toLowerCase() === preset.hex.toLowerCase()
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() =>
                        setValue('theme_accent', preset.hex, { shouldDirty: true })
                      }
                      title={`${preset.name} (${preset.hex})`}
                      className={`group relative h-10 w-10 shrink-0 rounded-full ring-offset-2 ring-offset-surface transition-all hover:scale-110 ${
                        isActive ? 'ring-2 ring-fg' : 'ring-1 ring-border-strong'
                      }`}
                      style={{ background: preset.hex }}
                      aria-label={preset.name}
                      aria-pressed={isActive}
                    >
                      {isActive && (
                        <Check
                          className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow"
                          strokeWidth={3}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </FormField>

            <FormField label={t('themeCustom')} error={errors.theme_accent?.message}>
              <div className="flex items-center gap-3">
                <Input
                  {...register('theme_accent')}
                  placeholder="#C9501C"
                  error={!!errors.theme_accent}
                  className="max-w-[12rem] font-mono"
                />
                {watchedAccent && /^#[0-9a-fA-F]{6}$/.test(watchedAccent) && (
                  <span
                    aria-hidden
                    className="h-9 w-9 shrink-0 rounded-full border border-border"
                    style={{ background: watchedAccent }}
                  />
                )}
              </div>
            </FormField>
          </CardContent>
        </Card>

        <div className="sticky bottom-3 z-10">
          <div className="flex items-center justify-end rounded-lg border border-border bg-surface/95 px-4 py-3 shadow-md backdrop-blur">
            <Button type="submit" disabled={pending || !isDirty}>
              {pending ? t('saving') : t('save')}
            </Button>
          </div>
        </div>
      </form>

      {/* Live preview */}
      <div className="lg:sticky lg:top-6 lg:self-start">
        <Card>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-fg">{t('preview')}</h3>
            <p className="mt-1 text-xs text-fg-muted">{t('previewHint')}</p>

            <div className="mt-4 overflow-hidden rounded-md border border-border bg-bg">
              <div
                className="flex items-center justify-between gap-3 border-b border-border bg-bg/85 px-4 py-3 backdrop-blur-md"
                dir={previewIsRTL ? 'rtl' : 'ltr'}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {watchedLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={watchedLogoUrl}
                      alt=""
                      className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-border-strong"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-xs font-semibold text-accent"
                    >
                      {(watchedName || '?').slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <p className={`truncate font-medium text-fg ${previewIsRTL ? 'text-lg' : 'font-display text-xl tracking-tight'}`}>
                    {watchedName || '—'}
                  </p>
                </div>
                <span
                  className="rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-fg-muted"
                  style={accentStyle}
                >
                  {t('previewTablePlaceholder')}
                </span>
              </div>
              <div className="space-y-2 px-4 py-3 text-xs text-fg-subtle">
                <div className="flex items-center gap-1.5">
                  <Globe className="h-3 w-3" />
                  <span>{LOCALE_OPTIONS.find(o => o.value === watchedLocale)?.label}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
