/** @type {import('tailwindcss').Config} */

// Colors come from CSS variables (src/index.css), so one class works in light and dark mode.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        canvas: token('canvas'),
        surface: token('surface'),
        subtle: token('subtle'),
        line: token('line'),
        ink: token('ink'),
        muted: token('muted'),
        faint: token('faint'),
        accent: token('accent'),
        'accent-ink': token('accent-ink'),
        'accent-soft': token('accent-soft'),
        positive: token('positive'),
        'positive-soft': token('positive-soft'),
        negative: token('negative'),
        'negative-soft': token('negative-soft'),
        warning: token('warning'),
        'warning-soft': token('warning-soft'),
        info: token('info'),
        'info-soft': token('info-soft'),
        // Kept for any leftover references to the old brand color.
        primary: token('accent'),
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgb(0 0 0 / 0.04), 0 0 0 1px rgb(var(--line))',
        pop: '0 8px 24px rgb(0 0 0 / 0.12), 0 0 0 1px rgb(var(--line))',
      },
      borderRadius: {
        xl: '0.75rem',
      },
    },
  },
  plugins: [],
}
