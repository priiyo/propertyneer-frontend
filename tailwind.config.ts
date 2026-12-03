import type { Config } from "tailwindcss";

/**
 * v0.4 "luxury PropTech" design tokens: warm graphite neutrals, deep pine brand and champagne gold,
 * on an ivory canvas. Every ramp keeps its old step names so existing components re-theme automatically.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { 50: "#f7f5f1", 100: "#eeeae2", 200: "#ddd7cb", 300: "#bfb7a8", 400: "#8e8576", 500: "#6a6356", 600: "#514b40", 700: "#3c372f", 800: "#29251f", 900: "#1a1815", 950: "#11100e" },
        brand: { 50: "#eef5f1", 100: "#d6e8de", 200: "#add1bf", 300: "#7bb39a", 400: "#4b9174", 500: "#2c745a", 600: "#1f5e48", 700: "#194c3b", 800: "#143d30", 900: "#0f2f25" },
        gold: { 50: "#fbf7ee", 100: "#f4ead3", 200: "#e8d4a8", 300: "#d8b97a", 400: "#c49a52", 500: "#a67d3a", 600: "#85622b" },
        canvas: "#f5f2ec"
      },
      fontFamily: {
        sans: ["Roboto", "Noto Sans Bengali", "system-ui", "sans-serif"],
        display: ["Roboto", "Noto Sans Bengali", "system-ui", "sans-serif"]
      },
      borderRadius: {
        "4xl": "2rem"
      },
      boxShadow: {
        card: "0 1px 0 rgba(26,24,21,.03), 0 10px 30px -14px rgba(26,24,21,.14)",
        lift: "0 24px 60px -20px rgba(26,24,21,.30)",
        glow: "0 0 0 1px rgba(196,154,82,.35), 0 12px 32px -12px rgba(196,154,82,.45)"
      }
    }
  },
  plugins: []
};
export default config;
