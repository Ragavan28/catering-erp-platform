/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F2547',
          50: '#EEF2F8',
          100: '#D4DFEE',
          600: '#1B3B6F',
          700: '#132D56',
          800: '#0F2547',
          900: '#0A1A33',
          950: '#061021',
        },
        brand: {
          green: '#16A34A',
          orange: '#EA580C',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 14px -4px rgba(15, 37, 71, 0.08), 0 1px 3px rgba(15, 37, 71, 0.04)',
        elevated: '0 10px 30px -10px rgba(15, 37, 71, 0.14)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1rem',
      },
    },
  },
  plugins: [],
};
