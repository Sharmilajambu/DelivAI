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
          950: "#000e21",
          900: "#001A3B", // Capgemini Dark
          850: "#0a264a",
          800: "#0e2a4a",
          700: "#1a4a7a", // Capgemini Mid
          600: "#2b5d8f",
        },
        emerald: {
          50: "#e8f4fb",
          100: "#d1e9f7",
          200: "#a3d3ef",
          300: "#75bce7",
          400: "#47a6de",
          500: "#0070AD", // Capgemini Blue
          600: "#005b8e",
          700: "#00476f",
          800: "#003250",
          900: "#001e31",
          950: "#00101c"
        },
        green: {
          50: "#e8f4fb",
          100: "#d1e9f7",
          200: "#a3d3ef",
          300: "#75bce7",
          400: "#47a6de",
          500: "#0070AD", // Capgemini Blue
          600: "#005b8e",
          700: "#00476f",
          800: "#003250",
          900: "#001e31",
          950: "#00101c"
        }
      },
      screens: {
        'xs': '480px',
      },
    },
  },
  plugins: [],
};
