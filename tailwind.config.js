/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#FFB7C5',
        'primary-dark': '#E895A8',
        secondary: '#FFB347',
        accent: '#90C695',
        bg: '#FFF9F5',
        'text-main': '#4A4A4A',
        'text-light': '#8A8A8A',
        budding: '#E8D5B7',
        early: '#FFE4B5',
        peak: '#FFB7C5',
        fading: '#D4C4A8',
      },
      fontFamily: {
        sans: ['Noto Sans SC', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
