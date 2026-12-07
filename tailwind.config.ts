import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#101B36",
          950: "#0A1124",
          900: "#101B36",
          800: "#19284D",
          700: "#243766",
        },
        royal: {
          DEFAULT: "#4169E1",
          50: "#EEF2FD",
          100: "#DBE4FA",
          200: "#B8C9F5",
          300: "#8AA6EE",
          400: "#6386E7",
          500: "#4169E1",
          600: "#3154C4",
          700: "#27439F",
        },
        canvas: "#F7F8FC",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#172033",
          muted: "#78839A",
          subtle: "#9AA3B5",
        },
        line: {
          DEFAULT: "#E7EAF1",
          strong: "#D5DBE7",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "var(--font-geist)", "system-ui", "sans-serif"],
        display: ["var(--font-geist)", "var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        xs: "0 1px 2px rgba(16, 27, 54, 0.04)",
        card: "0 1px 2px rgba(16, 27, 54, 0.04), 0 6px 20px -6px rgba(16, 27, 54, 0.07)",
        "card-hover": "0 4px 12px rgba(16, 27, 54, 0.06), 0 18px 36px -12px rgba(16, 27, 54, 0.12)",
        modal: "0 20px 60px -15px rgba(16, 27, 54, 0.22)",
        glow: "0 8px 24px -6px rgba(65, 105, 225, 0.35)",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
