import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: "var(--background)",
          alt:     "var(--background-alt)",
        },
        foreground: {
          DEFAULT: "var(--foreground)",
          soft:    "var(--foreground-soft)",
        },
        border: {
          DEFAULT: "var(--border)",
          strong:  "var(--border-strong)",
        },
        muted:      "var(--muted)",
        accent:     {
          DEFAULT: "var(--accent)",
          soft:    "var(--accent-soft)",
          strong:  "var(--accent-strong)",
          fg:      "var(--accent-fg)",
        },
        marker: {
          DEFAULT: "var(--marker)",
          ink:     "var(--marker-ink)",
        },
        surface: {
          DEFAULT: "var(--surface-card)",
          card:    "var(--surface-card)",
          1:       "var(--surface-1)",
          2:       "var(--surface-2)",
          3:       "var(--surface-3)",
        },
        urgent: {
          critical: "var(--urgency-critical)",
          high:     "var(--urgency-high)",
          medium:   "var(--urgency-medium)",
          low:      "var(--urgency-low)",
        },
      },
      borderRadius: {
        sm: "var(--r-sm)",
        md: "var(--r-md)",
        lg: "var(--r-lg)",
        xl: "var(--r-xl)",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
      },
      fontFamily: {
        // Inter for what you read, Plex Mono for what you scan.
        sans:    ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Inter", "system-ui", "sans-serif"],
        mono:    ["IBM Plex Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      transitionTimingFunction: {
        settle: "var(--ease)",
        travel: "var(--ease-in-out)",
        spring: "var(--ease-spring)",
      },
      keyframes: {
        rise: {
          from: { opacity: "0", transform: "translate3d(0,8px,0)" },
          to:   { opacity: "1", transform: "none" },
        },
        mark: {
          from: { backgroundSize: "0% 34%" },
          to:   { backgroundSize: "100% 34%" },
        },
      },
      animation: {
        rise: "rise 320ms var(--ease) backwards",
        mark: "mark 420ms var(--ease-in-out) backwards",
      },
    },
  },
  plugins: [],
};

export default config;
