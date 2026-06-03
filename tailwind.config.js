/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        coral: '#FF9E70',
        cream: '#F6F6EF',
        'brand-blue': '#A8C8D5',
        'brand-yellow': '#FDDFA9',
        gold: '#CCB88F',
        'dark-brown': '#561815',
        'deep-brown': '#471F1D',
      },
      fontFamily: {
        display: ['"Denim Ink"', 'sans-serif'],
        script: ['"Dancing Script"', 'cursive'],
      },
    },
  },
  plugins: [],
}
