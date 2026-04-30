import { pickLocalized, type LocaleCode } from '@/lib/menu-locale'

interface Props {
  value: Record<string, string> | null | undefined
  locale: LocaleCode
  fallback?: LocaleCode
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div'
  className?: string
}

export function LocalizedText({
  value,
  locale,
  fallback = 'fr',
  as: Tag = 'span',
  className,
}: Props) {
  const text = pickLocalized(value, locale, fallback)
  if (!text) return null
  return <Tag className={className}>{text}</Tag>
}
