/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        arabic: ['Amiri', 'Traditional Arabic', 'serif'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        'surface-muted': 'var(--bg-surface-muted)',
        borderc: 'var(--border-color)',
        ink: 'var(--text-primary)',
        'ink-muted': 'var(--text-muted)',
        emeraldBrand: {
          50: '#ECF8F3',
          100: '#D1EFE5',
          200: '#A4DEC9',
          500: '#168A6C',
          600: '#0F6E56',
          700: '#0B5542',
          900: '#063327',
        },
        amberBrand: {
          50: '#FBF5E8',
          100: '#F7ECD7',
          500: '#C99635',
          600: '#B07D24',
          700: '#8A5F17',
        },
        sapphire: {
          50: '#EEF4FA',
          100: '#DBE8F4',
          500: '#356E9E',
          600: '#2B5B84',
          700: '#1F4464',
        },
        coral: {
          50: '#FDF1ED',
          100: '#F9E1D8',
          500: '#CF6544',
          600: '#BA5333',
          700: '#943F24',
        },
        tealBrand: {
          50: '#ECF7F7',
          100: '#D3ECEC',
          500: '#219090',
          600: '#197575',
        },
        plum: {
          50: '#F2EFF9',
          100: '#E5DFF3',
          500: '#69579A',
          600: '#564585',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 20, 0.04), 0 4px 16px rgba(15, 23, 20, 0.04)',
        'card-hover': '0 4px 12px rgba(15, 23, 20, 0.06), 0 12px 28px rgba(15, 23, 20, 0.07)',
      },
    },
  },
  plugins: [],
};
