import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        linen: {
          50: "#faf8f5",
          100: "#f3efe8",
          200: "#e6ddd0",
          300: "#d4c5b0",
          400: "#b8a088",
          500: "#9a8268",
          600: "#7d6852",
          700: "#655343",
          800: "#544538",
          900: "#473c32",
        },
        sage: {
          50: "#f4f7f4",
          100: "#e4ebe4",
          200: "#c9d7c9",
          300: "#a3bba3",
          400: "#779677",
          500: "#5a7a5a",
          600: "#466146",
          700: "#394f39",
          800: "#304130",
          900: "#293629",
        },
        terracotta: {
          50: "#faf6f3",
          100: "#f0e6de",
          200: "#e4c9b4",
          400: "#c9886a",
          600: "#b45837",
          700: "#9a4a2e",
        },
      },
      fontSize: {
        display: ["5rem", { lineHeight: "1", letterSpacing: "-0.02em" }],
        headline: ["3.5rem", { lineHeight: "1.08", letterSpacing: "-0.01em" }],
      },
      boxShadow: {
        warm: "0 8px 32px rgba(180, 88, 55, 0.08)",
        card: "0 2px 12px rgba(71, 60, 50, 0.06)",
        lift: "0 4px 24px rgba(71, 60, 50, 0.10)",
        image: "0 2px 16px rgba(71, 60, 50, 0.12)",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        inherit: "inherit",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
