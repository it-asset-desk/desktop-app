/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['IBM Plex Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Warm Arabic + Forest Green semantic tokens (mapped dynamically for Light & Dark)
        slate: {
          950: 'rgb(var(--warm-950) / <alpha-value>)',
          900: 'rgb(var(--warm-900) / <alpha-value>)',
          800: 'rgb(var(--warm-800) / <alpha-value>)',
          700: 'rgb(var(--warm-700) / <alpha-value>)',
          600: 'rgb(var(--warm-600) / <alpha-value>)',
          500: 'rgb(var(--warm-500) / <alpha-value>)',
          400: 'rgb(var(--warm-400) / <alpha-value>)',
          300: 'rgb(var(--warm-300) / <alpha-value>)',
          200: 'rgb(var(--warm-200) / <alpha-value>)',
          100: 'rgb(var(--warm-100) / <alpha-value>)',
          50:  'rgb(var(--warm-50) / <alpha-value>)',
        },
        emerald: {
          950: 'rgb(var(--forest-950) / <alpha-value>)',
          900: 'rgb(var(--forest-900) / <alpha-value>)',
          800: 'rgb(var(--forest-800) / <alpha-value>)',
          700: 'rgb(var(--forest-700) / <alpha-value>)',
          600: 'rgb(var(--forest-600) / <alpha-value>)',
          500: 'rgb(var(--forest-500) / <alpha-value>)',
          400: 'rgb(var(--forest-400) / <alpha-value>)',
          300: 'rgb(var(--forest-300) / <alpha-value>)',
          200: 'rgb(var(--forest-200) / <alpha-value>)',
          100: 'rgb(var(--forest-100) / <alpha-value>)',
          50:  'rgb(var(--forest-50) / <alpha-value>)',
        },
        primary: {
          50: '#eef7f2',
          100: '#d5ebdf',
          500: '#246b49',
          600: '#1e5a3e',
          700: '#16452f',
        },
      },
    },
  },
  plugins: [],
};
