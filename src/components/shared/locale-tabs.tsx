'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

const LOCALES = [
  { code: 'ar-MA', label: 'العربية', dir: 'rtl' as const },
  { code: 'fr',   label: 'Français', dir: 'ltr' as const },
  { code: 'en',   label: 'English',  dir: 'ltr' as const },
]

export type LocaleCode = 'ar-MA' | 'fr' | 'en'
export type LocaleValue = Partial<Record<LocaleCode, string>>

interface Props {
  value: LocaleValue
  onChange: (value: LocaleValue) => void
  defaultLocale: LocaleCode
  renderInput: (props: {
    locale: LocaleCode
    dir: 'ltr' | 'rtl'
    value: string
    onChange: (v: string) => void
  }) => React.ReactNode
  className?: string
}

export function LocaleTabs({ value, onChange, defaultLocale, renderInput, className }: Props) {
  return (
    <Tabs defaultValue={defaultLocale} className={cn('w-full', className)}>
      <TabsList>
        {LOCALES.map((l) => (
          <TabsTrigger key={l.code} value={l.code}>
            {l.label}
            {l.code === defaultLocale && <span className="ms-1 text-xs text-fg-muted">·</span>}
          </TabsTrigger>
        ))}
      </TabsList>
      {LOCALES.map((l) => (
        <TabsContent key={l.code} value={l.code} className="pt-3">
          {renderInput({
            locale: l.code as LocaleCode,
            dir: l.dir,
            value: value[l.code as LocaleCode] ?? '',
            onChange: (v) => onChange({ ...value, [l.code]: v }),
          })}
        </TabsContent>
      ))}
    </Tabs>
  )
}
