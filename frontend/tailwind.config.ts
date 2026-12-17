import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "var(--primary)",
          dark: "var(--primary-dark)",
          light: "var(--primary-light)",
        },
        accent: "var(--accent)",
        background: "var(--background)",
        card: "var(--card)",
        foreground: "var(--foreground)",
        muted: {
          DEFAULT: "var(--primary-light)",
          foreground: "var(--muted-foreground)",
        },
        border: "var(--border)",
        destructive: "var(--destructive)",
        warning: "var(--warning)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        urdu: ['"Noto Nastaliq Urdu"', "serif"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
      },
      boxShadow: {
        slim: "0 1px 2px rgba(26, 36, 32, 0.06)",
      },
    },
  },
  plugins: [],
};
export default config;
