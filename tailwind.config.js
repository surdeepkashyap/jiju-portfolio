/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        void: '#03050b',
        obsidian: '#070c17',
        starlight: '#eef3fb',
        nebula: '#9aa8c4',
        gold: {
          300: '#fae0aa',
          400: '#f0c878',
          500: '#dfae56',
          600: '#b98732',
        },
        cosmos: {
          300: '#a8d5ff',
          400: '#72b8ff',
          500: '#4294eb',
        },
      },
      animation: {
        'spin-slow': 'spin 48s linear infinite',
        'pulse-subtle': 'pulseSubtle 6s ease-in-out infinite',
      },
      keyframes: {
        pulseSubtle: {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
