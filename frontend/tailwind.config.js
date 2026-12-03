/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        navy: {
          900: '#081a30',
          800: '#0c2443',
          700: '#102e54',
        },
      },
    },
  },
  plugins: [],
};