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
 * The mobile tab bar — a floating glass capsule rather than an edge-to-edge
 * strip, so the aurora reads underneath it and the bar belongs to the app
 * instead of to the device.
 *
 * The active marker is a single shared element (`layoutId="tab-beam"`).
 * Framer Motion measures its old and new box across renders and springs it
 * between them, so switching tabs slides one light along the bar rather
 * than cross-fading five independent pills. That continuity is the whole
 * point: it tells you where you came from.
 */
export function BottomTabs({ active }: { active: string }) {
  return (
    <nav
      aria-label="Primary navigation"
      className="md:hidden fixed inset-x-0 z-40 flex justify-center px-3"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 10px)" }}
    >
      <motion.ul
        initial={{ y: 70, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 30, delay: 0.1 }}
        className="flex w-full max-w-md"
        style={{
          background: "var(--glass-tint)",
          backdropFilter: "blur(26px) saturate(1.8)",
          WebkitBackdropFilter: "blur(26px) saturate(1.8)",
          border: "1px solid var(--border)",
          borderRadius: "999px",
          boxShadow: "var(--shadow-lg)",
          padding: "7px 6px",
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
                  borderRadius: "999px",
                  transition: "color var(--dur) var(--ease)",
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="tab-beam"
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      borderRadius: "999px",
                      background: "var(--accent-gradient)",
                      boxShadow: "var(--accent-glow)",
                    }}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}

                {/* The icon lifts slightly when its tab takes over, which
                    reads as the tab standing up to meet you. */}
                <motion.span
                  className="relative w-[20px] h-[20px]"
                  animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.06 : 1 }}
                  whileTap={{ scale: 0.86 }}
                  transition={{ type: "spring", stiffness: 500, damping: 24 }}
                >
                  {t.icon}
                </motion.span>

                <span
                  className="relative font-display"
                  style={{
                    fontSize: "9.5px",
                    fontWeight: 700,
                    lineHeight: 1,
                    letterSpacing: "0.02em",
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
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <path d="M8 12l3 3 5-6" />
    </svg>
  );
}
function ReadingsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 18.5z" />
      <path d="M8 3v18" />
    </svg>
  );
}
function TimetableIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="18" height="17" rx="4.5" />
      <path d="M8 2.5v4M16 2.5v4M3 10.5h18" />
    </svg>
  );
}
function ResourcesIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2l2 2h8.3A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" />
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
