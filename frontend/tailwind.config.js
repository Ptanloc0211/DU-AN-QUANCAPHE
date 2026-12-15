/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        coffee: {
          50: '#fdf8f3',
          100: '#f9ebd9',
          200: '#f1d4b2',
          500: '#b4692e',
          700: '#7a4018',
          900: '#3f200d',
        },
      },
    },
  },
  plugins: [],
}
