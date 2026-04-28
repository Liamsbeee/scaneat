import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['ar-MA', 'fr', 'en'],
  defaultLocale: 'fr',
  localePrefix: 'always',
})
