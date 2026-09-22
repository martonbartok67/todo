"use client";

/**
 * A 2px reading-progress beam pinned to the top of the viewport.
 *
 * `useScroll` + `useSpring` drive a scaleX transform on the compositor, so
 * this costs nothing per frame: no React re-render happens while scrolling,
 * because the motion value is written straight to the style.
 *
 * Note what this component does NOT do: return `null` under reduced motion.
 * `useReducedMotion` reads `matchMedia` on the first client render but is
 * always false on the server, so branching the markup on it deletes a node
 * that the server emitted and every sibling after it hydrates against the
 * wrong element. The beam is hidden in CSS instead (see globals.css).
 */
import { motion, useScroll, useSpring } from "framer-motion";

export function ScrollBeam() {
  const { scrollYProgress } = useScroll();
  const width = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden
      className="scroll-beam fixed top-0 inset-x-0 z-50 origin-left"
      style={{
        height: "2px",
        scaleX: width,
        background: "var(--accent-gradient)",
        boxShadow: "var(--accent-glow)",
      }}
    />
  );
}
