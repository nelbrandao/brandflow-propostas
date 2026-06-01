/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          900: "#1F3864",
          700: "#2E75B6",
          300: "#BDD7EE",
          50:  "#EBF3FB",
        },
      },
      fontFamily: {
        sans: ["Calibri", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
