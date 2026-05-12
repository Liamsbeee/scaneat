import type { Config } from 'tailwindcss'
import { fontFamily } from 'tailwindcss/defaultTheme'

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx,js,jsx,mdx}'],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: { '2xl': '1200px' },
    },
    extend: {
      colors: {
        bg:      'var(--color-bg)',
        surface: 'var(--color-surface)',
        fg: {
          DEFAULT: 'var(--color-fg)',
          muted:   'var(--color-fg-muted)',
          subtle:  'var(--color-fg-subtle)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          hover:   'var(--color-accent-hover)',
          subtle:  'var(--color-accent-subtle)',
          fg:      'var(--color-accent-fg)',
        },
        teal: {
          DEFAULT: 'var(--color-teal)',
          hover:   'var(--color-teal-hover)',
          subtle:  'var(--color-teal-subtle)',
          fg:      'var(--color-teal-fg)',
        },
        success: { DEFAULT: 'var(--color-success)', subtle: 'var(--color-success-subtle)' },
        warning: { DEFAULT: 'var(--color-warning)', subtle: 'var(--color-warning-subtle)' },
        danger:  { DEFAULT: 'var(--color-danger)',  subtle: 'var(--color-danger-subtle)'  },
        info:    { DEFAULT: 'var(--color-info)',    subtle: 'var(--color-info-subtle)'    },
        border: {
          DEFAULT: 'var(--color-border)',
          strong:  'var(--color-border-strong)',
        },
      },
      fontFamily: {
        sans:    ['var(--font-inter)', ...fontFamily.sans],
        arabic:  ['var(--font-ibm-plex-arabic)', 'var(--font-inter)', ...fontFamily.sans],
        display: ['var(--font-display)', 'Cormorant Garamond', 'Georgia', 'serif'],
      },
      fontSize: {
        'xs':      ['0.75rem',  { lineHeight: '1.4',  letterSpacing: '0.01em'  }],
        'sm':      ['0.875rem', { lineHeight: '1.5'                            }],
        'base':    ['1rem',     { lineHeight: '1.6'                            }],
        'lg':      ['1.125rem', { lineHeight: '1.5'                            }],
        'xl':      ['1.25rem',  { lineHeight: '1.4'                            }],
        '2xl':     ['1.5rem',   { lineHeight: '1.3',  letterSpacing: '-0.01em' }],
        '3xl':     ['1.875rem', { lineHeight: '1.2',  letterSpacing: '-0.015em'}],
        'display': ['clamp(1.75rem, 4vw, 3rem)', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
      },
      borderRadius: {
        none:    '0',
        xs:      'var(--radius-xs)',
        sm:      'var(--radius-sm)',
        md:      'var(--radius-md)',
        lg:      'var(--radius-lg)',
        xl:      'var(--radius-xl)',
        full:    '9999px',
        DEFAULT: 'var(--radius-sm)',
      },
      boxShadow: {
        xs:   '0 1px 2px rgba(var(--shadow-rgb) / 0.04)',
        sm:   '0 1px 4px rgba(var(--shadow-rgb) / 0.06), 0 1px 2px rgba(var(--shadow-rgb) / 0.04)',
        md:   '0 4px 12px rgba(var(--shadow-rgb) / 0.08), 0 1px 3px rgba(var(--shadow-rgb) / 0.04)',
        lg:   '0 8px 24px rgba(var(--shadow-rgb) / 0.10), 0 2px 6px rgba(var(--shadow-rgb) / 0.05)',
        none: 'none',
      },
      transitionTimingFunction: {
        'out-quart': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'fade-in':   { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'scale-in':  { '0%': { opacity: '0', transform: 'scale(0.97)' }, '100%': { opacity: '1', transform: 'scale(1)' } },
        'pulse-badge': { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.6' } },
        // Three Ken Burns variants — slow zoom + pan to make item photos
        // feel "alive". Variants offset duration + direction so cards on
        // the same screen don't breathe in sync.
        'ken-a': {
          '0%, 100%': { transform: 'scale(1) translate3d(0, 0, 0)' },
          '50%':      { transform: 'scale(1.08) translate3d(0, -2%, 0)' },
        },
        'ken-b': {
          '0%, 100%': { transform: 'scale(1.06) translate3d(2%, 0, 0)' },
          '50%':      { transform: 'scale(1.10) translate3d(-2%, -1%, 0)' },
        },
        'ken-c': {
          '0%, 100%': { transform: 'scale(1.04) translate3d(-1%, 1%, 0)' },
          '50%':      { transform: 'scale(1.09) translate3d(1%, -2%, 0)' },
        },
      },
      animation: {
        'fade-in':     'fade-in 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in':    'scale-in 200ms cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-badge': 'pulse-badge 2s ease-in-out infinite',
        'ken-a':       'ken-a 11s ease-in-out infinite',
        'ken-b':       'ken-b 13s ease-in-out infinite',
        'ken-c':       'ken-c 15s ease-in-out infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

export default config
