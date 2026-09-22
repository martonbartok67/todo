"use client";

/**
 * Route-level entrance.
 *
 * `template.tsx` (unlike `layout.tsx`) is remounted on every navigation, so
 * this is the one place in the App Router where a page transition can live
 * without wiring a router listener by hand.
 *
 * The move is deliberately small — 10px of travel and a hair of scale. A
 * page transition is read peripherally; anything larger turns every tab tap
 * into a wait. Reduced motion is handled by Framer itself, which reduces
 * transform animations to opacity when the user asks for less movement, so
 * the markup stays identical on the server and the client.
 */
import { motion } from "framer-motion";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.995 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
