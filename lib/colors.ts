/**
 * 🎨 Per-course accent colours.
 *
 * One palette, one hash, so a subject is the same colour everywhere.
 *
 * Retuned for the PRISM language: these sit on a dark, luminous field and
 * are used as glowing dots and tinted headers, so they are picked at high
 * chroma and mid lightness. That is the range that survives both a bright
 * porcelain background and a near-black one without either washing out or
 * turning into mud. The palette is hue-spread rather than a single-hue
 * ramp: subjects need to be told apart at a glance, not ordered.
 */

const PALETTE = [
  "#6C5CE7", // violet
  "#00C2CB", // teal
  "#F0567A", // rose
  "#F79A2B", // amber
  "#3D8BFD", // azure
  "#18B87C", // emerald
  "#B15BE0", // orchid
  "#FF6B4A", // coral
  "#D9B400", // gold
  "#4ECDC4", // aqua
] as const;

/** Subjects whose colour should be stable regardless of their exact title. */
const BY_KEYWORD: Record<string, string> = {
  economics:     "#18B87C",
  mathematics:   "#B15BE0",
  math:          "#B15BE0",
  statistics:    "#00C2CB",
  marketing:     "#F0567A",
  psychology:    "#F79A2B",
  strategy:      "#FF6B4A",
  biology:       "#6C5CE7",
  communication: "#3D8BFD",
  organisational:"#D9B400",
  organizational:"#D9B400",
  business:      "#4ECDC4",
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
