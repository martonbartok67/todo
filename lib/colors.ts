/**
 * 🎨 Per-course accent colours.
 *
 * One palette, one hash, so a subject is the same colour everywhere.
 *
 * Tuned for INK: these print as small solid pips and 3px rules against
 * either bone or near-black, so they are picked at printing-ink chroma —
 * saturated but not fluorescent, and mid-lightness so neither background
 * swallows them. No violet anywhere: that hue belongs to the highlighter's
 * opposite corner of the wheel and muddies against lime.
 *
 * The palette is hue-spread rather than a single-hue ramp: subjects need
 * to be told apart at a glance, not ordered.
 */

const PALETTE = [
  "#C2371F", // vermilion
  "#1E6F5C", // pine
  "#B4671A", // ochre
  "#2C5F8A", // prussian
  "#9A1F4B", // carmine
  "#4C7A1F", // moss
  "#A8871B", // brass
  "#1F6C86", // petrol
  "#7A3B12", // umber
  "#3F5E2A", // olive
] as const;

/** Subjects whose colour should be stable regardless of their exact title. */
const BY_KEYWORD: Record<string, string> = {
  economics:     "#1E6F5C",
  mathematics:   "#9A1F4B",
  math:          "#9A1F4B",
  statistics:    "#1F6C86",
  marketing:     "#C2371F",
  psychology:    "#B4671A",
  strategy:      "#7A3B12",
  biology:       "#4C7A1F",
  communication: "#2C5F8A",
  organisational:"#A8871B",
  organizational:"#A8871B",
  business:      "#3F5E2A",
};

function hashPick(name: string): string {
  // FNV-ish rolling hash — stable across server and client renders, which
  // matters because these colours are emitted during SSR.
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

/** The accent colour for a course. An explicit `accentColor` always wins. */
export function courseColor(name: string, accentColor?: string | null): string {
  if (accentColor) return accentColor;
  const lc = (name ?? "").toLowerCase();
  for (const [key, val] of Object.entries(BY_KEYWORD)) {
    if (lc.includes(key)) return val;
  }
  return hashPick(name ?? "");
}

/** Short initials for a course, for avatar-style badges. E.g. "OB", "IB". */
export function courseInitials(name: string): string {
  const words = (name ?? "")
    .replace(/[^A-Za-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !/^\d+$/.test(w));
  if (!words.length) return (name ?? "?").slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
