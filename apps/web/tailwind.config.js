/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        guru: {
          50: '#eef8fc',
          100: '#d7eff8',
          200: '#b3dff0',
          300: '#7fc6e3',
          400: '#41a7d1',
          500: '#0ea5e9',
          600: '#0282ad',
          700: '#07688a',
          800: '#0c2b3a',
          900: '#071822',
          950: '#040e15',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
