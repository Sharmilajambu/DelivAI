/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./hooks/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: "#0a1628",
          800: "#0f1f3d",
          700: "#152a4f",
          600: "#1e3a5f",
        },
      },
      screens: {
        'xs': '480px',
      },
    },
  },
  plugins: [],
};
