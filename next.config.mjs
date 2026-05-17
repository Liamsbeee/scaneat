import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Force SWC to transpile these deps. They ship ES2022 syntax (static {} blocks)
  // that Safari < 16.4 / iOS < 16.4 can't parse, which silently kills hydration on
  // older iPads. Listed deps are the ones we've actually seen cause SyntaxError on
  // iPadOS 15.4.
  transpilePackages: [
    'intl-messageformat',
    '@formatjs/icu-messageformat-parser',
    '@formatjs/icu-skeleton-parser',
    '@formatjs/fast-memoize',
    '@formatjs/ecma402-abstract',
    'next-intl',
    'use-intl',
  ],
}

export default withNextIntl(nextConfig)
