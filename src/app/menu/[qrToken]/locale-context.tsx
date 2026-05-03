'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { LocaleCode } from '@/lib/menu-locale'
import { localeDir } from '@/lib/menu-locale'
import type { MenuMessages } from './_messages'

interface Ctx {
  locale: LocaleCode
  setLocale: (l: LocaleCode) => void
  t: MenuMessages
}

const LocaleContext = createContext<Ctx | null>(null)

interface Props {
  initialLocale: LocaleCode
  messages: Record<LocaleCode, MenuMessages>
  children: ReactNode
}

export function MenuLocaleProvider({ initialLocale, messages, children }: Props) {
  const [locale, setLocale] = useState<LocaleCode>(initialLocale)

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = localeDir(locale)
  }, [locale])

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: messages[locale] }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useMenuLocale() {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useMenuLocale must be used inside MenuLocaleProvider')
  return ctx
}
