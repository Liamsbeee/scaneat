'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useLocale } from 'next-intl'
import Link from 'next/link'
import { signInSchema, type SignInValues } from '@/lib/validations/auth'
import { createClient } from '@/lib/supabase/client'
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
    const supabase = createClient()
    const { data, error } = await supabase.auth.signInWithPassword(values)
    if (error) {
      setError('root', { message: error.message })
      return
    }
    if (!data.user) {
      setError('root', { message: 'Sign in failed' })
      return
    }

    // Resolve the target route CLIENT-SIDE using the just-issued in-memory
    // session. A server action here would race Safari/iPad's cookie write
    // and intermittently bounce the user back to /sign-in.
    const userId = data.user.id
    const [adminRes, memberRes] = await Promise.all([
      supabase.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle(),
      supabase
        .from('restaurant_members')
        .select('role')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle(),
    ])

    let route = `/${locale}/onboarding`
    if (adminRes.data) route = `/${locale}/admin`
    else if (memberRes.data?.role === 'owner')   route = `/${locale}/dashboard`
    else if (memberRes.data?.role === 'kitchen') route = `/${locale}/kitchen`
    else if (memberRes.data?.role === 'waiter')  route = `/${locale}/waiter`

    // Full page reload (not router.push) so the browser actually commits the
    // new auth cookies before the next server request — fixes iPad/Safari
    // intermittent "bounce-back-to-signin" after successful login.
    window.location.assign(route)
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
