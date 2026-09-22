"use client";

/**
 * A number that rolls to its value instead of snapping to it.
 *
 * Used for the header stats, where the count changes as tasks complete:
 * seeing "7" become "6" by travelling through the gap tells you something
 * happened without a toast or a flash.
 *
 * Implementation notes:
 *  - `animate()` drives a motion value; the DOM text is written from the
 *    subscription, so the surrounding React tree never re-renders per frame.
 *  - Reduced motion returns the plain number — a rolling counter is exactly
 *    the kind of ambient movement that clause exists to remove.
 */
import { useEffect, useRef } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";

export function CountUp({ to, duration = 0.7 }: { to: number; duration?: number }) {
  const still = useReducedMotion();
  const ref   = useRef<HTMLSpanElement>(null);
  const value = useMotionValue(0);

  useEffect(() => {
    if (still) return;
    const controls = animate(value, to, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = String(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [to, duration, still, value]);

  if (still) return <span>{to}</span>;

  // The initial text is the real value so the number is correct in the
  // server-rendered HTML and for anything reading the DOM before hydration.
  return <span ref={ref}>{to}</span>;
}
