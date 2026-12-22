/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      colors: {
        // Chủ đề Cà phê Thủ công (Artisan Roastery): Warm Oat, Steamed Milk, Caramel & Dark Roast
        coffee: {
          50: '#FAF7F2',
          100: '#F2EAE0',
          200: '#E5D7C6',
          500: '#B86B35',
          700: '#5C341D',
          900: '#26150C',
        },
        matcha: {
          50: '#EFF5F0',
          700: '#2E5339',
        },
      },
    },
  },
  plugins: [],
}
