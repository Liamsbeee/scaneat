export type LocaleCode = 'ar-MA' | 'fr' | 'en'

export const PUBLIC_LOCALES: ReadonlyArray<LocaleCode> = ['ar-MA', 'fr', 'en']

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === 'string' && (PUBLIC_LOCALES as ReadonlyArray<string>).includes(value)
}

export function pickLocalized(
  obj: Record<string, string> | null | undefined,
  preferred: LocaleCode,
  fallback: LocaleCode = 'fr',
): string {
  if (!obj) return ''
  return (
    obj[preferred] ||
    obj[fallback] ||
    Object.values(obj).find((v) => v && v.trim()) ||
    ''
  )
}

export function localeDir(locale: LocaleCode): 'rtl' | 'ltr' {
  return locale === 'ar-MA' ? 'rtl' : 'ltr'
}
