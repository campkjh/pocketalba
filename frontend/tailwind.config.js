/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#EBF2FF',
          100: '#D6E5FF',
          200: '#ADC9FF',
          300: '#7AABFF',
          400: '#3D85FF',
          500: '#0064FF',
          600: '#0052D6',
          700: '#0040A8',
        },
        surface: '#F8FAFC',
      },
      fontFamily: {
        sans: ['Pretendard Variable', 'Pretendard', 'A2z', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 8px 24px rgba(0,0,0,0.10), 0 2px 6px rgba(0,0,0,0.04)',
      },
    },
  },
  plugins: [],
};
