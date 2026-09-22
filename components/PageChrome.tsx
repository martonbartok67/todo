import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { Sidebar } from "./Sidebar";
import { BottomTabs } from "./BottomTabs";
import { ScrollBeam } from "./ScrollBeam";

export type PageId = "tasks" | "resources" | "readings" | "timetable" | "settings";

export function PageChrome({
  active,
  course,
  children,
}: {
  active: PageId;
  course?: { id: string; name: string };
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex" style={{ color: "var(--foreground)" }}>
      {/* A hairline of the beam across the very top, tracking scroll depth.
          It is the only always-visible progress affordance on mobile, where
          there is no scrollbar. */}
      <ScrollBeam />

      {/* Desktop rail — hidden on mobile */}
      <Sidebar active={active} course={course} />

      {/* Main column */}
      <main className="flex-1 min-w-0">
        <div className="max-w-2xl mx-auto md:px-4 md:pt-6 md:pb-8">

          {/* Mobile subject breadcrumb — safe-area aware */}
          {course && (
            <div
              className="md:hidden px-4 pb-2 flex items-center gap-2"
              style={{ paddingTop: "calc(env(safe-area-inset-top) + 16px)" }}
            >
              <Link
                href="/"
                className="tap-target"
                style={{ fontSize: "12px", fontWeight: 600, color: "var(--muted)", padding: "4px 0" }}
              >
                ← Tasks
              </Link>
              <span style={{ fontSize: "12px", color: "var(--border-strong)" }}>/</span>
              <span className="truncate font-display"
                    style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "-0.02em" }}>
                {course.name}
              </span>
            </div>
          )}

          {/* Desktop theme toggle */}
          <div className="hidden md:flex justify-end mb-3">
            <ThemeToggle />
          </div>

          {/* Content.
              The horizontal gutter is each page's own 16px header/body
              padding, and the device's left/right safe-area is already
              applied once, globally, on `body` (app/globals.css) — adding
              it again here would double-inset on a notched phone in
              landscape. Only the bottom inset belongs on this wrapper: it
              clears the floating tab capsule (56px tall + its 10px gap),
              which `body` doesn't account for. */}
          <div
            className="md:px-0 md:pt-0 md:pb-0"
            style={{
              paddingTop:    course ? "8px" : "0",
              paddingBottom: "calc(86px + env(safe-area-inset-bottom))",
            }}
          >
            {children}
          </div>
        </div>
      </main>

      <BottomTabs active={active} />
    </div>
  );
}
