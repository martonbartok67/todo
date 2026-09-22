"use client";
import { forwardRef, useState, useTransition } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, useReducedMotion } from "framer-motion";
import { completeTask, uncompleteTask } from "@/app/actions/tasks";
import type { EnrichedTask, UrgencyLevel } from "@/lib/tasks";
import { formatDateTimeShort } from "@/lib/format";
import { courseColor } from "@/lib/colors";

const URGENCY_COLOR: Record<UrgencyLevel, string> = {
  critical: "var(--urgency-critical)",
  high:     "var(--urgency-high)",
  medium:   "var(--urgency-medium)",
  low:      "var(--urgency-low)",
  none:     "var(--muted)",
};

const ITEM_TYPE_LABEL: Record<string, string> = {
  online_upload:    "Upload",
  discussion_topic: "Discussion",
  online_quiz:      "Quiz",
  external_tool:    "External",
  Page:             "Page",
  File:             "File",
  ExternalUrl:      "Link",
  Assignment:       "Assignment",
  Quiz:             "Quiz",
  Discussion:       "Discussion",
};

/** Past this many pixels of horizontal drag, releasing toggles the task. */
const SWIPE_THRESHOLD = 76;

type TaskCardProps = {
  task:          EnrichedTask;
  /** `alsoIds` carries the rolled-up satellites, so they complete together. */
  onComplete?:   (id: number, alsoIds?: number[]) => void;
  onUncomplete?: (id: number, alsoIds?: number[]) => void;
  disabled?:     boolean;
  /** Suppress the course name — redundant inside a per-subject group. */
  hideCourse?:   boolean;
};

/**
 * forwardRef is not optional here: these rows render inside
 * `<AnimatePresence mode="popLayout">`, and Framer Motion's PopChild needs
 * to attach a ref to its direct child to measure it during exit. Without it
 * React logs "Function components cannot be given refs" and the pop-out
 * animation measures nothing.
 */
export const TaskCard = forwardRef<HTMLLIElement, TaskCardProps>(function TaskCard({
  task, onComplete, onUncomplete, disabled, hideCourse,
}, ref) {
  const [expanded, setExpanded]      = useState(false);
  const [burst, setBurst]            = useState(0);   // bumped per completion
  const [dragging, setDragging]      = useState(false);
  const [isPending, startTransition] = useTransition();
  const still = useReducedMotion();

  const done         = !!task.completedAt;
  // Clips/slides/recordings this unit absorbed (lib/unit-rollup.ts). They
  // are not rows of their own any more, so the card is the only place
  // they can still be seen, opened and ticked off individually.
  const rolledUp     = task.rolledUp ?? [];
  const rolledUpIds  = rolledUp.map((c) => c.id);
  const hasContent   = !!task.description || rolledUp.length > 0;
  const typeLabel    = task.itemType ? (ITEM_TYPE_LABEL[task.itemType] ?? null) : null;
  const urgencyColor = URGENCY_COLOR[done ? "none" : task.urgency];
  const accent       = courseColor(task.courseName);

  // A deadline we derived from the timetable is worth flagging: it is an
  // inference from the lecture schedule, not something Canvas published.
  const fromTimetable = task.deadlineSource === "timetable";

  // Swipe-to-toggle. `x` is the live drag offset; the backdrop's opacity and
  // the icon's scale are derived from it, so the row reports how close the
  // gesture is to firing instead of succeeding or failing silently.
  const x            = useMotionValue(0);
  const swipeOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1]);
  const swipeScale   = useTransform(x, [0, SWIPE_THRESHOLD], [0.5, 1.15]);

  const handleToggle = () => {
    if (!done) setBurst((n) => n + 1);
    startTransition(() => {
      if (done) (onUncomplete ?? uncompleteTask)(task.id, rolledUpIds);
      else      (onComplete   ?? completeTask)(task.id, rolledUpIds);
    });
  };

  /** Tick off one absorbed satellite without touching its unit. */
  const handleChildToggle = (childId: number) => {
    startTransition(() => { completeTask(childId); });
  };

  return (
    <motion.li
      ref={ref}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -28, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 420, damping: 36 }}
      className="row relative"
      style={{ opacity: isPending ? 0.5 : 1 }}
    >
      {/* What the swipe reveals underneath the row. Rendered unconditionally
          (it is invisible until the row moves): branching this on
          `useReducedMotion` would change the markup between the server and
          the first client render and break hydration for the whole list. */}
      {!disabled && (
        <motion.div
          aria-hidden
          className="absolute inset-0 flex items-center pl-5"
          style={{
            opacity: swipeOpacity,
            background: done
              ? "color-mix(in srgb, var(--muted) 16%, transparent)"
              : "var(--accent-gradient)",
            color: done ? "var(--foreground)" : "var(--accent-fg)",
          }}
        >
          <motion.span style={{ scale: swipeScale }}>
            {done ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                   strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 4v4h4" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                   strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12.5 L9.5 18 L20 6.5" />
              </svg>
            )}
          </motion.span>
        </motion.div>
      )}

      <motion.div
        className="relative"
        style={{
          x,
          background: "transparent",
          // Without this a mouse drag paints a text selection across the
          // row, since titles opt into selection globally.
          userSelect: dragging ? "none" : undefined,
          WebkitUserSelect: dragging ? "none" : undefined,
        }}
        /* Swipe stays available under reduced motion: it is direct
           manipulation the user drives, not ambient animation. */
        drag={disabled ? false : "x"}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0, right: 0.55 }}
        onDragStart={() => setDragging(true)}
        onDragEnd={(_, info) => {
          if (info.offset.x > SWIPE_THRESHOLD && !disabled && !isPending) handleToggle();
          // Cleared on the next tick so the click synthesised at the end of
          // the gesture still sees `dragging` and doesn't expand the row.
          setTimeout(() => setDragging(false), 0);
        }}
        whileDrag={{ cursor: "grabbing" }}
      >
        {/* Row background travels with the drag so the reveal underneath
            is only visible where the row has actually moved. */}
        <span
          aria-hidden
          className="absolute inset-0"
          style={{ background: "var(--glass-tint)", backdropFilter: "blur(var(--glass-blur))" }}
        />

        {/* Urgency rail — a bar rather than a coloured word, so the list
            scans vertically without reading anything. Its glow is the only
            thing that separates "due today" from "due in a fortnight" at a
            glance on a dense screen. */}
        {!done && (
          <span
            aria-hidden
            style={{
              position: "absolute", left: 0, top: 8, bottom: 8, width: "3px",
              borderRadius: "0 4px 4px 0", background: urgencyColor,
              opacity: task.urgency === "none" ? 0.3 : 1,
              boxShadow: task.urgency === "critical"
                ? `0 0 14px 0 ${urgencyColor}`
                : "none",
            }}
          />
        )}

        <div className="relative flex items-start gap-3" style={{ padding: "14px 14px 14px 17px" }}>
          {/* Checkbox. The tick is drawn (pathLength 0→1) rather than shown,
              and completion throws a short burst of sparks — the one moment
              in the app worth celebrating. */}
          <motion.button
            disabled={disabled || isPending}
            onClick={handleToggle}
            className="tap-target relative"
            whileTap={{ scale: 0.82 }}
            animate={done ? { scale: [1, 1.28, 1] } : { scale: 1 }}
            transition={{ type: "spring", stiffness: 520, damping: 16 }}
            style={{
              marginTop: "1px", flexShrink: 0,
              width: "22px", height: "22px", borderRadius: "50%",
              border: `2px solid ${done ? "transparent" : urgencyColor}`,
              background: done ? "var(--accent-gradient)" : "transparent",
              boxShadow: done ? "var(--accent-glow)" : "none",
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: disabled ? "not-allowed" : "pointer",
              opacity: disabled ? 0.4 : 1,
            }}
            aria-label={done ? "Mark incomplete" : "Mark complete"}
          >
            <AnimatePresence>
              {done && (
                <motion.svg
                  width="12" height="12" viewBox="0 0 12 12" fill="none"
                  stroke="var(--accent-fg)" strokeWidth="2.6"
                  strokeLinecap="round" strokeLinejoin="round"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                >
                  <motion.path
                    d="M2.5 6.4 L4.8 8.7 L9.5 3.6"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                  />
                </motion.svg>
              )}
            </AnimatePresence>

            <Burst key={burst} fire={burst > 0 && done && !still} />
          </motion.button>

          {/* Content */}
          <div
            className="flex-1 min-w-0"
            style={{ cursor: hasContent ? "pointer" : "default" }}
            onClick={() => { if (!dragging && hasContent) setExpanded((v) => !v); }}
          >
            <div className="flex items-start gap-1.5">
              <p
                className="task-title"
                style={{
                  fontSize: "14.5px", fontWeight: 600, lineHeight: 1.35,
                  flex: 1, minWidth: 0, letterSpacing: "-0.015em",
                  color: done ? "var(--muted)" : "var(--foreground)",
                  textDecoration: done ? "line-through" : "none",
                  textDecorationThickness: "1.5px",
                  transition: "color var(--dur) var(--ease)",
                }}
              >
                {task.title}
              </p>
              {hasContent && (
                <motion.span
                  animate={{ rotate: expanded ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  style={{
                    flexShrink: 0, color: "var(--muted)", marginTop: "4px",
                    lineHeight: 0, display: "inline-block",
                  }}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 9l7 7 7-7" />
                  </svg>
                </motion.span>
              )}
            </div>

            {/* Meta row */}
            <div className="flex items-center gap-x-2 gap-y-1 flex-wrap" style={{ marginTop: "7px" }}>
              {!hideCourse && (
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <span aria-hidden style={{
                    width: "7px", height: "7px", borderRadius: "50%",
                    background: accent, flexShrink: 0,
                    boxShadow: `0 0 8px -1px ${accent}`,
                  }} />
                  <span
                    className="truncate"
                    style={{ fontSize: "11.5px", fontWeight: 550, color: "var(--muted)", maxWidth: "150px" }}
                  >
                    {task.courseName}
                  </span>
                </span>
              )}

              {typeLabel && (
                <span style={{ fontSize: "11px", color: "var(--muted)", opacity: 0.75 }}>{typeLabel}</span>
              )}
              {task.pointsPossible != null && (
                <span className="tabular-nums font-display" style={{ fontSize: "11px", color: "var(--muted)", opacity: 0.75 }}>
                  {task.pointsPossible} pt
                </span>
              )}
              {rolledUp.length > 0 && (
                <span
                  className="tabular-nums font-display"
                  title={`Includes ${rolledUp.length} item${rolledUp.length === 1 ? "" : "s"} for this unit — tap to list them`}
                  style={{
                    fontSize: "10.5px", fontWeight: 700, color: accent,
                    background: `color-mix(in srgb, ${accent} 15%, transparent)`,
                    boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${accent} 26%, transparent)`,
                    borderRadius: "999px", padding: "1px 8px", lineHeight: 1.55,
                  }}
                >
                  +{rolledUp.length}
                </span>
              )}

              <span className="ml-auto shrink-0 flex items-center gap-1.5">
                {task.dueAt && !done && (
                  <span
                    className="chip tabular-nums font-display"
                    style={{ color: urgencyColor }}
                    title={fromTimetable ? "Derived from the lecture timetable" : undefined}
                  >
                    {fromTimetable && (
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
                           stroke="currentColor" strokeWidth="2.6"
                           strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <rect x="3" y="4.5" width="18" height="17" rx="3" />
                        <path d="M8 2.5v4M16 2.5v4M3 10h18" />
                      </svg>
                    )}
                    {formatDateTimeShort(task.dueAt)}
                  </span>
                )}
                {done && task.completedAt && (
                  <span className="tabular-nums font-display" style={{ fontSize: "11px", color: "var(--muted)" }}>
                    ✓ {formatDateTimeShort(task.completedAt)}
                  </span>
                )}
              </span>
            </div>
          </div>

          {task.url && (
            <motion.a
              href={task.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="tap-target"
              whileHover={{ scale: 1.15, rotate: 8, color: "var(--accent)" }}
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 500, damping: 20 }}
              style={{ flexShrink: 0, color: "var(--muted)", padding: "3px", lineHeight: 0 }}
              aria-label="Open in Canvas"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                   strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 4h6v6M20 4l-8.5 8.5" />
                <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
              </svg>
            </motion.a>
          )}
        </div>

        <AnimatePresence initial={false}>
          {expanded && hasContent && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              style={{ overflow: "hidden", position: "relative" }}
            >
              <div style={{
                margin: "0 14px 14px 17px", padding: "12px 14px",
                background: "var(--surface-1)",
                border: "1px solid var(--border)",
                borderRadius: "var(--r-md)",
              }}>
                {task.description && (
                  <p style={{
                    fontSize: "12.5px", color: "var(--foreground-soft)",
                    lineHeight: 1.7, whiteSpace: "pre-wrap",
                  }}>
                    {task.description}
                  </p>
                )}

                {rolledUp.length > 0 && (
                  <div style={{ marginTop: task.description ? "12px" : 0 }}>
                    <p className="section-label" style={{ marginBottom: "7px" }}>
                      Part of this unit
                    </p>
                    <ul style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      {rolledUp.map((child, i) => (
                        <motion.li
                          key={child.id}
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.03 * i, duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="flex items-center gap-2"
                          style={{ padding: "3px 0" }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <motion.button
                            disabled={disabled || isPending}
                            onClick={() => handleChildToggle(child.id)}
                            className="tap-target"
                            whileTap={{ scale: 0.8 }}
                            whileHover={{ borderColor: "var(--accent)" }}
                            style={{
                              flexShrink: 0, width: "15px", height: "15px",
                              borderRadius: "50%", border: "1.8px solid var(--muted)",
                              background: "transparent",
                              cursor: disabled ? "not-allowed" : "pointer",
                              opacity: disabled ? 0.4 : 0.7,
                            }}
                            aria-label={`Mark "${child.title}" complete`}
                          />
                          <span
                            className="truncate"
                            style={{ fontSize: "12px", color: "var(--foreground-soft)", flex: 1, minWidth: 0 }}
                          >
                            {child.title}
                          </span>
                          {child.pointsPossible != null && (
                            <span className="tabular-nums font-display shrink-0" style={{
                              fontSize: "10.5px", color: "var(--muted)", opacity: 0.75,
                            }}>
                              {child.pointsPossible} pt
                            </span>
                          )}
                          {child.url && (
                            <a
                              href={child.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="tap-target hover:opacity-70 transition-opacity shrink-0"
                              style={{ color: "var(--muted)", padding: "2px", lineHeight: 0 }}
                              aria-label={`Open "${child.title}" in Canvas`}
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                   strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M14 4h6v6M20 4l-8.5 8.5" />
                                <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
                              </svg>
                            </a>
                          )}
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.li>
  );
});

/**
 * Eight sparks thrown outward from the checkbox on completion.
 *
 * Remounted via a `key` that increments per completion, so the animation
 * replays on every tick rather than only on first mount. Pointer events are
 * off and the whole thing is absolutely positioned, so it can never affect
 * layout or intercept the next tap.
 */
function Burst({ fire }: { fire: boolean }) {
  if (!fire) return null;

  return (
    <span aria-hidden className="absolute inset-0 pointer-events-none">
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2"
            initial={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            animate={{
              opacity: 0,
              x: Math.cos(angle) * 19,
              y: Math.sin(angle) * 19,
              scale: 0.3,
            }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            style={{
              width: "3.5px", height: "3.5px", borderRadius: "50%",
              background: "var(--accent)", marginLeft: "-1.75px", marginTop: "-1.75px",
            }}
          />
        );
      })}
    </span>
  );
}
