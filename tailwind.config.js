/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f0f4fa',
          100: '#dce6f2',
          200: '#c1d3e8',
          300: '#96b5d6',
          400: '#648fbd',
          500: '#4270a2',
          600: '#325885',
          700: '#2a476c',
          800: '#1d3451',
          900: '#162840',
          950: '#0d1b2e',
        },
        lav: {
          50: '#f6f4fe',
          100: '#eeeafa',
          200: '#e0d9f7',
          300: '#c9bdf0',
          400: '#ab97e6',
          500: '#8e72da',
          600: '#7d57cc',
          700: '#6c47b2',
          800: '#5a3d92',
          900: '#4c3576',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(13, 27, 46, 0.06), 0 4px 16px rgba(13, 27, 46, 0.06)',
        'card-hover': '0 4px 8px rgba(13, 27, 46, 0.08), 0 8px 24px rgba(13, 27, 46, 0.1)',
      },
    },
  },
  plugins: [],
};
