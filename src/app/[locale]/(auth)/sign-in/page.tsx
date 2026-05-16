'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useLocale } from 'next-intl'
import Link from 'next/link'
import { signInSchema, type SignInValues } from '@/lib/validations/auth'
import { signInAction } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function SignInPage() {
  const t = useTranslations('auth.signIn')
  const locale = useLocale()

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } =
    useForm<SignInValues>({ resolver: zodResolver(signInSchema) })

  async function onSubmit(values: SignInValues) {
    const result = await signInAction({ ...values, locale })
    if (result.error) {
      setError('root', { message: result.error })
      return
    }
    if (result.route) {
      // Hard navigation so the browser commits the just-set auth cookies
      // before the destination page's first server request fires.
      window.location.assign(result.route)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <FormField label={t('email')} error={errors.email?.message}>
            <Input type="email" autoComplete="email" {...register('email')} error={!!errors.email} />
          </FormField>

          <FormField label={t('password')} error={errors.password?.message}>
            <Input type="password" autoComplete="current-password" {...register('password')} error={!!errors.password} />
          </FormField>

          <div className="flex justify-end rtl:justify-start">
            <Link href={`/${locale}/forgot-password`} className="text-sm text-accent hover:underline">
              {t('forgotPassword')}
            </Link>
          </div>

          {errors.root && (
            <p className="text-sm text-danger">{errors.root.message}</p>
          )}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? '…' : t('submit')}
          </Button>

          <p className="text-center text-sm text-fg-muted">
            {t('noAccount')}{' '}
            <Link href={`/${locale}/sign-up`} className="text-accent hover:underline font-medium">
              {t('signUp')}
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
