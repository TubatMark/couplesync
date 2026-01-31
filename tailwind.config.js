/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // CoupleSync Brand Colors from PRD
        coral: {
          DEFAULT: "#F87171",
          50: "#FEF2F2",
          100: "#FEE2E2",
          200: "#FECACA",
          300: "#FCA5A5",
          400: "#F87171",
          500: "#EF4444",
          600: "#DC2626",
        },
        rose: {
          muted: "#FDA4AF",
        },
        warmgray: {
          DEFAULT: "#F5F5F4",
          50: "#FAFAF9",
          100: "#F5F5F4",
          200: "#E7E5E4",
          300: "#D6D3D1",
        },
        charcoal: {
          DEFAULT: "#292524",
          light: "#44403C",
          dark: "#1C1917",
        },
      },
      fontFamily: {
        sans: ["Quicksand", "system-ui", "sans-serif"],
        display: ["Lexend", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
