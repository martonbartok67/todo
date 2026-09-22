"use client";

/**
 * The desktop rail (md+).
 *
 * Same idea as the mobile tab bar: one shared marker (`layoutId="nav-beam"`)
 * springs between rows instead of each row fading its own background, so
 * navigation reads as a single light moving down the rail.
 *
 * Purely presentational — no fetching, no state. Active state is passed in.
 */
import Link from "next/link";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: ReactNode;
};

const MAIN_NAV: NavItem[] = [
  { id: "tasks",     label: "Tasks",     href: "/",          icon: <SquareIcon /> },
  { id: "resources", label: "Resources", href: "/resources", icon: <FolderIcon /> },
  { id: "readings",  label: "Readings",  href: "/readings",  icon: <BookIcon /> },
  { id: "timetable", label: "Schedule",  href: "/timetable", icon: <ClockIcon /> },
  { id: "settings",  label: "Settings",  href: "/settings",  icon: <GearIcon /> },
];

export function Sidebar({
  active,
  course,
}: {
  active: string;
  course?: { id: string; name: string };
}) {
  return (
    <aside
      className="hidden md:flex w-64 shrink-0 flex-col gap-1.5 h-screen sticky top-0 px-4 py-7"
      style={{
        background: "color-mix(in srgb, var(--background-alt) 55%, transparent)",
        backdropFilter: "blur(24px) saturate(1.5)",
        WebkitBackdropFilter: "blur(24px) saturate(1.5)",
        borderRight: "1px solid var(--border)",
      }}
    >
      {/* Wordmark. The mark itself carries the beam and rotates a few
          degrees on hover — the one piece of pure personality in the rail. */}
      <div className="px-2 pb-6 mb-3" style={{ borderBottom: "1px solid var(--border)" }}>
        <Link href="/" className="flex items-center gap-3 group">
          <motion.span
            aria-hidden
            whileHover={{ rotate: -8, scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 420, damping: 18 }}
            style={{
              width: "34px", height: "34px", borderRadius: "12px",
              background: "var(--accent-gradient)", color: "var(--accent-fg)",
              display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0, boxShadow: "var(--accent-glow)",
            }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12.5 L9.5 18 L20 6.5" />
            </svg>
          </motion.span>
          <span className="min-w-0">
            <span className="font-display block" style={{
              fontSize: "15px", fontWeight: 700,
              letterSpacing: "-0.03em", color: "var(--foreground)",
            }}>
              Canvas Sync
            </span>
            <span className="section-label" style={{ fontSize: "9.5px" }}>
              Task tracker
            </span>
          </span>
        </Link>
      </div>

      {MAIN_NAV.map((item) => {
        const isActive = item.id === active;
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className="relative flex items-center gap-3 px-3 py-2.5 text-[13.5px]"
            style={{
              borderRadius: "999px",
              fontWeight: isActive ? 650 : 500,
              color: isActive ? "var(--accent-fg)" : "var(--muted)",
              transition: "color var(--dur) var(--ease)",
            }}
          >
            {isActive && (
              <motion.span
                layoutId="nav-beam"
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
            <span className="relative w-[18px] h-[18px] shrink-0">{item.icon}</span>
            <span className="relative flex-1 truncate">{item.label}</span>
          </Link>
        );
      })}

      {/* Course context — only inside /subjects/[id]. It slides in from the
          rail's edge so it reads as a drawer opening, not a card appearing. */}
      {course && (
        <motion.div
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="card mt-7 px-4 py-3.5"
        >
          <p className="section-label">Subject</p>
          <p className="font-display text-[13.5px] font-bold mt-2 truncate"
             style={{ letterSpacing: "-0.02em" }}>
            {course.name}
          </p>
          <Link
            href="/"
            className="text-[11px] mt-2.5 inline-flex items-center gap-1 transition-opacity hover:opacity-70"
            style={{ color: "var(--muted)", fontWeight: 600 }}
          >
            <span aria-hidden>←</span> All subjects
          </Link>
        </motion.div>
      )}

      <div className="mt-auto pt-4" style={{ borderTop: "1px solid var(--border)" }}>
        {/* ThemeToggle is rendered by PageChrome */}
        <div id="sidebar-theme-slot" />
      </div>
    </aside>
  );
}

// ── icons ─────────────────────────────────────────────────────────────────

function SquareIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="5" />
      <path d="M8 12l3 3 5-6" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 18.5z" />
      <path d="M8 3v18" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2l2 2h8.3A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
         strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3" />
    </svg>
  );
}
