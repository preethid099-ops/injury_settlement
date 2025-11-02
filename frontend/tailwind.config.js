/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/pages/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          50: '#f0f5ff',
          100: '#e0eafc',
          200: '#c7d5f8',
          300: '#a2b8f1',
          400: '#7a94e8',
          500: '#5371df',
          600: '#3a4fd0',
          700: '#333fba',
          800: '#2d3597',
          900: '#293076',
        },
        secondary: {
          50: '#f3f9f0',
          100: '#e4f2df',
          200: '#c8e5be',
          300: '#a3d194',
          400: '#7fb866',
          500: '#5a9c3d',
          600: '#457e30',
          700: '#386229',
          800: '#304f26',
          900: '#294122',
        },
      },
    },
    borderColor: {
      border: "hsl(var(--border))",
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
};
