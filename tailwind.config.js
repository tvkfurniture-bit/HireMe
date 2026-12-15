/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF9F6',
        charcoal: {
          DEFAULT: '#242521',
          soft: '#3B3D37',
          muted: '#5C5D56',
        },
        terracotta: {
          DEFAULT: '#D97736',
          dark: '#B85A1F',
          deep: '#9A4816',
          tint: '#FDF3EC',
        },
        forest: {
          DEFAULT: '#38765A',
          dark: '#2B5C46',
          tint: '#EEF6F2',
        },
        sand: {
          DEFAULT: '#F0EDE5',
          border: '#E4E0D5',
          dark: '#DDD7C8',
        },
        status: {
          danger: '#B91C1C',
          dangerTint: '#FEF2F2',
          warning: '#A16207',
          warningTint: '#FEFCE8',
          info: '#1E40AF',
          infoTint: '#EFF6FF',
        },
      },
      fontFamily: {
        display: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 2px rgba(36, 37, 33, 0.05)',
        card: '0 2px 8px rgba(36, 37, 33, 0.06)',
        elevated: '0 8px 24px rgba(36, 37, 33, 0.08)',
      },
      borderRadius: {
        card: '12px',
        modal: '16px',
      },
      maxWidth: {
        container: '1280px',
      },
    },
  },
  plugins: [],
};
