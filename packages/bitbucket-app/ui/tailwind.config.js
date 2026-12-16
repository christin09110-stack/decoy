/** Decoy's own tokens: the baggage X-ray console. Colours are CSS variables so light and dark swap underneath. */
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{svelte,ts}'],
  darkMode: ['variant', ['[data-color-mode="dark"] &', '@media (prefers-color-scheme: dark) { :root:not([data-color-mode="light"]) & }']],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      ground: 'rgb(var(--ground) / <alpha-value>)',
      panel: 'rgb(var(--panel) / <alpha-value>)',
      well: 'rgb(var(--well) / <alpha-value>)',
      ink: 'rgb(var(--ink) / <alpha-value>)',
      muted: 'rgb(var(--muted) / <alpha-value>)',
      rule: 'rgb(var(--rule) / <alpha-value>)',
      cobalt: 'rgb(var(--cobalt) / <alpha-value>)',
      'on-cobalt': 'rgb(var(--on-cobalt) / <alpha-value>)',
      threat: 'rgb(var(--threat) / <alpha-value>)',
      'threat-wash': 'rgb(var(--threat-wash) / <alpha-value>)',
      clear: 'rgb(var(--clear) / <alpha-value>)',
      'clear-wash': 'rgb(var(--clear-wash) / <alpha-value>)',
      mark: 'rgb(var(--mark) / <alpha-value>)',
      'mark-wash': 'rgb(var(--mark-wash) / <alpha-value>)',
    },
    fontFamily: {
      display: ['"Archivo Variable"', 'Archivo', 'system-ui', 'sans-serif'],
      sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
      mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
    },
    fontSize: {
      micro: ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.06em' }],
      small: ['0.8125rem', { lineHeight: '1.25rem' }],
      body: ['0.9375rem', { lineHeight: '1.5rem' }],
      lead: ['1.0625rem', { lineHeight: '1.625rem' }],
      title: ['1.375rem', { lineHeight: '1.75rem' }],
      headline: ['clamp(1.5rem, 1.1rem + 1.6vw, 2.25rem)', { lineHeight: '1.15' }],
      tray: ['3.5rem', { lineHeight: '1' }],
    },
    borderRadius: { none: '0', sm: '2px', DEFAULT: '4px', full: '9999px' },
    extend: {
      maxWidth: { measure: '62ch', room: '72rem' },
      keyframes: {
        sweep: { '0%': { transform: 'translateY(-4px)', opacity: '0' }, '8%': { opacity: '1' }, '92%': { opacity: '1' }, '100%': { transform: 'translateY(var(--sweep-to, 400px))', opacity: '0' } },
      },
      animation: { sweep: 'sweep 1.4s cubic-bezier(.4,0,.2,1) 1 both' },
    },
  },
  plugins: [],
};
