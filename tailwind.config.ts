import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        apple: {
          blue:    '#0071e3',
          'blue-hover': '#0077ed',
          dark:    '#1d1d1f',
          gray:    '#6e6e73',
          'light-gray': '#f5f5f7',
          border:  '#d2d2d7',
          white:   '#ffffff',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      fontSize: {
        '5xl': ['3rem', { lineHeight: '1.08', letterSpacing: '-0.003em' }],
        '6xl': ['3.75rem', { lineHeight: '1.05', letterSpacing: '-0.015em' }],
        '7xl': ['4.5rem', { lineHeight: '1.05', letterSpacing: '-0.015em' }],
      },
      borderRadius: {
        apple: '18px',
        'apple-sm': '12px',
        'apple-lg': '28px',
      },
      boxShadow: {
        'apple-sm': '0 2px 8px rgba(0,0,0,0.08)',
        'apple':    '0 4px 20px rgba(0,0,0,0.08)',
        'apple-lg': '0 8px 40px rgba(0,0,0,0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
