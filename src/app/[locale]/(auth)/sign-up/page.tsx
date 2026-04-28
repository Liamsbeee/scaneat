'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter, useParams } from 'next/navigation'
import { signUpSchema, type SignUpValues } from '@/lib/validations/auth'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function SignUpPage() {
  const t = useTranslations('auth.signUp')
  const router = useRouter()
  const { locale } = useParams<{ locale: string }>()

  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } =
    useForm<SignUpValues>({ resolver: zodResolver(signUpSchema) })

  async function onSubmit({ name, email, password }: SignUpValues) {
    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback?next=/${locale}/onboarding`,
      },
    })
    if (error) {
      setError('root', { message: error.message })
      return
    }
    router.push(`/${locale}/onboarding`)
    router.refresh()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          <FormField label={t('name')} error={errors.name?.message}>
            <Input autoComplete="name" {...register('name')} error={!!errors.name} />
          </FormField>
          <FormField label={t('email')} error={errors.email?.message}>
            <Input type="email" autoComplete="email" {...register('email')} error={!!errors.email} />
          </FormField>
          <FormField label={t('password')} error={errors.password?.message}>
            <Input type="password" autoComplete="new-password" {...register('password')} error={!!errors.password} />
          </FormField>

          {errors.root && <p className="text-sm text-danger">{errors.root.message}</p>}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? '…' : t('submit')}
          </Button>

          <p className="text-center text-sm text-fg-muted">
            {t('hasAccount')}{' '}
            <Link href={`/${locale}/sign-in`} className="text-accent hover:underline font-medium">
              {t('signIn')}
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
