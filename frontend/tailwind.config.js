/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Đồng bộ bảng màu POS365 F&B Blue & White cho toàn bộ dự án
        coffee: {
          50: '#f0f4f8',
          100: '#e7f1ff',
          200: '#dce4ee',
          500: '#1d8cf8',
          700: '#0d6efd',
          900: '#084298',
        },
        p365: {
          primary: '#0d6efd',
          dark: '#0a58ca',
          deep: '#084298',
          soft: '#e7f1ff',
          bg: '#f0f4f8',
          border: '#dce4ee',
        },
      },
    },
  },
  plugins: [],
}
