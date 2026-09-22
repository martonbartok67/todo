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
          2:       "var(--accent-2)",
          soft:    "var(--accent-soft)",
          strong:  "var(--accent-strong)",
          fg:      "var(--accent-fg)",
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
        sm:   "var(--shadow-sm)",
        md:   "var(--shadow-md)",
        lg:   "var(--shadow-lg)",
        glow: "var(--accent-glow)",
      },
      backgroundImage: {
        beam: "var(--accent-gradient)",
      },
      fontFamily: {
        // Space Grotesk carries titles and numerals; Inter carries prose.
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
        sans:    ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono:    ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      transitionTimingFunction: {
        settle: "var(--ease)",
        travel: "var(--ease-in-out)",
        spring: "var(--ease-spring)",
      },
      keyframes: {
        rise: {
          from: { opacity: "0", transform: "translate3d(0,14px,0) scale(0.985)" },
          to:   { opacity: "1", transform: "none" },
        },
        beam: {
          "0%":   { backgroundPosition: "0% center" },
          "100%": { backgroundPosition: "200% center" },
        },
      },
      animation: {
        rise: "rise 520ms var(--ease) backwards",
        beam: "beam 9s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
