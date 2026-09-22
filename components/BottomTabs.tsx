"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

type Tab = { id: string; label: string; href: string; icon: ReactNode };

const TABS: Tab[] = [
  { id: "tasks",     label: "Tasks",    href: "/",          icon: <TasksIcon /> },
  { id: "readings",  label: "Readings", href: "/readings",  icon: <ReadingsIcon /> },
  { id: "timetable", label: "Schedule", href: "/timetable", icon: <TimetableIcon /> },
  { id: "resources", label: "Files",    href: "/resources", icon: <ResourcesIcon /> },
  { id: "settings",  label: "Settings", href: "/settings",  icon: <SettingsIcon /> },
];

/**
 * The mobile tab bar — a floating slab rather than an edge-to-edge strip,
 * so the grid reads around it and the bar belongs to the app instead of to
 * the device.
 *
 * The active marker is a single shared element (`layoutId="tab-mark"`).
 * Framer Motion measures its old and new box across renders and springs it
 * between them, so switching tabs slides one inverted block along the bar
 * rather than cross-fading five independent pills. The spring is stiff and
 * heavily damped on purpose: the block should arrive, not swing.
 */
export function BottomTabs({ active }: { active: string }) {
  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed inset-x-0 z-40 flex justify-center px-3"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 10px)" }}
    >
      <motion.ul
        initial={{ y: 70 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 600, damping: 42, delay: 0.06 }}
        className="flex w-full max-w-md"
        style={{
          background: "var(--surface-card)",
          border: "1px solid var(--border-strong)",
          borderRadius: "var(--r-lg)",
          boxShadow: "var(--shadow-md)",
          padding: "6px",
        }}
      >
        {TABS.map((t) => {
          const isActive = t.id === active;
          return (
            <li key={t.id} className="flex-1">
              <Link
                href={t.href}
                aria-current={isActive ? "page" : undefined}
                className="relative flex flex-col items-center justify-center gap-[3px] w-full"
                style={{
                  color: isActive ? "var(--accent-fg)" : "var(--muted)",
                  minHeight: "46px",
                  borderRadius: "var(--r-md)",
                  transition: "color var(--dur) var(--ease)",
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="tab-mark"
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      borderRadius: "var(--r-md)",
                      background: "var(--accent)",
                    }}
                    transition={{ type: "spring", stiffness: 700, damping: 44 }}
                  />
                )}

                {/* The icon lifts slightly when its tab takes over, which
                    reads as the tab standing up to meet you. */}
                <motion.span
                  className="relative w-[20px] h-[20px]"
                  animate={{ y: isActive ? -1 : 0 }}
                  whileTap={{ scale: 0.88 }}
                  transition={{ type: "spring", stiffness: 800, damping: 30 }}
                >
                  {t.icon}
                </motion.span>

                <span
                  className="relative font-mono"
                  style={{
                    fontSize: "9px",
                    fontWeight: 500,
                    lineHeight: 1,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  {t.label}
                </span>
              </Link>
            </li>
          );
        })}
      </motion.ul>
    </nav>
  );
}

function TasksIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 12l3 3 5-6" />
    </svg>
  );
}
function ReadingsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 3.5h16v17H4z" />
      <path d="M8 3v18" />
    </svg>
  );
}
function TimetableIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="18" height="17" rx="2" />
      <path d="M8 2.5v4M16 2.5v4M3 10.5h18" />
    </svg>
  );
}
function ResourcesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6.5h6l2 2h10v10.5H3z" />
    </svg>
  );
}
function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3" />
    </svg>
  );
}
