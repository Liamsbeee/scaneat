import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { signInFormAction } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { FormField } from '@/components/shared/form-field'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { locale } = await params
  const { error } = await searchParams
  const t = await getTranslations('auth.signIn')

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={signInFormAction} className="flex flex-col gap-4">
          <input type="hidden" name="locale" value={locale} />

          <FormField label={t('email')}>
            <Input
              name="email"
              type="email"
              autoComplete="email"
              required
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              inputMode="email"
            />
          </FormField>

          <FormField label={t('password')}>
            <Input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </FormField>

          <div className="flex justify-end rtl:justify-start">
            <Link href={`/${locale}/forgot-password`} className="text-sm text-accent hover:underline">
              {t('forgotPassword')}
            </Link>
          </div>

          {error && (
            <p className="text-sm text-danger">{error}</p>
          )}

          <Button type="submit" className="w-full">
            {t('submit')}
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
