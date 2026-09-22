"use client";

/**
 * Light/dark switch.
 *
 * The icon is one SVG whose sun rays retract and whose disc grows a bite
 * taken out of it, rather than two icons cross-fading. Morphing the same
 * shape is what makes the control feel like a physical switch: the moon
 * *is* the sun, eclipsed.
 *
 * Hydration: `next-themes` can only know the real theme in the browser, so
 * a same-sized placeholder renders until `mounted` flips. Skipping that
 * shows the wrong icon for a frame and shifts the layout.
 */
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { motion } from "framer-motion";

const RAYS = [
  [12, 2.2, 12, 4.4], [12, 19.6, 12, 21.8],
  [2.2, 12, 4.4, 12], [19.6, 12, 21.8, 12],
  [5.0, 5.0, 6.6, 6.6], [17.4, 17.4, 19.0, 19.0],
  [5.0, 19.0, 6.6, 17.4], [17.4, 6.6, 19.0, 5.0],
];

export function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div
        aria-hidden
        className="w-10 h-10 rounded-full"
        style={{ background: "var(--surface-1)", border: "1px solid var(--border)" }}
      />
    );
  }

  const isDark = theme === "dark";
  const next   = isDark ? "light" : "dark";

  return (
    <motion.button
      aria-label={`Switch to ${next} mode`}
      onClick={() => setTheme(next)}
      whileHover={{ scale: 1.07 }}
      whileTap={{ scale: 0.88, rotate: isDark ? -35 : 35 }}
      transition={{ type: "spring", stiffness: 480, damping: 18 }}
      className="w-10 h-10 rounded-full flex items-center justify-center"
      style={{
        background: "var(--surface-1)",
        border: "1px solid var(--border)",
        color: "var(--foreground)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           strokeWidth="2" strokeLinecap="round">
        <defs>
          {/* The bite. Moving the black circle out of frame turns the moon
              back into a full disc — one animated attribute, no path morph. */}
          <mask id="theme-bite">
            <rect width="24" height="24" fill="white" />
            {/* `initial` is required, not decorative: Framer renders SVG
                geometry through attributes, and an animated attribute with
                no initial value is written as the string "undefined" on the
                first frame, which the SVG parser rejects. */}
            <motion.circle
              r={7.2}
              fill="black"
              initial={{ cx: isDark ? 17 : 30, cy: isDark ? 7 : 0 }}
              animate={{ cx: isDark ? 17 : 30, cy: isDark ? 7 : 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
            />
          </mask>
        </defs>

        <motion.circle
          cx="12" cy="12"
          fill="currentColor"
          stroke="none"
          mask="url(#theme-bite)"
          initial={{ r: isDark ? 8.4 : 5 }}
          animate={{ r: isDark ? 8.4 : 5 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
        />

        <motion.g
          animate={{ opacity: isDark ? 0 : 1, rotate: isDark ? 45 : 0, scale: isDark ? 0.5 : 1 }}
          style={{ originX: "12px", originY: "12px" }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {RAYS.map(([x1, y1, x2, y2]) => (
            <line key={`${x1}-${y1}`} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </motion.g>
      </svg>
    </motion.button>
  );
}
