/**
 * Read-only tools exposed to Claude through /api/mcp/[key].
 * DB tools read what the daily sync already stored in Turso (fast).
 * Live tools call Canvas directly for things the sync does not store.
 * Nothing here writes to Canvas or to the database.
 */
type InValue = string | number | boolean | null;
type HranaValue = { type: string; value?: string | number; base64?: string };

// Raw Turso HTTP (/v2/pipeline): @libsql/client 0.6.x polls /v1/jobs, which Turso answers with 400.
function toHrana(v: InValue): HranaValue {
  if (v === null) return { type: "null" };
  if (typeof v === "boolean") return { type: "integer", value: v ? "1" : "0" };
  if (typeof v === "number") return Number.isInteger(v) ? { type: "integer", value: String(v) } : { type: "float", value: v };
  return { type: "text", value: v };
}

function fromHrana(v: HranaValue): unknown {
  if (v.type === "null") return null;
  if (v.type === "integer") return Number(v.value);
  return v.value ?? v.base64 ?? null;
}

async function q(sql: string, args: InValue[] = []): Promise<Array<Record<string, unknown>>> {
  const url = process.env.TURSO_DATABASE_URL;
  const token = process.env.TURSO_AUTH_TOKEN;
  if (!url || !token) throw new Error("Missing TURSO_DATABASE_URL / TURSO_AUTH_TOKEN");
  const res = await fetch(`${url.replace(/^libsql:\/\//, "https://")}/v2/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [{ type: "execute", stmt: { sql, args: args.map(toHrana) } }, { type: "close" }] }),
    cache: "no-store",
  });
  if (res.status === 401) throw new Error("Turso rejected the auth token (401). It may be expired.");
  if (!res.ok) throw new Error(`Turso HTTP ${res.status}`);
  const body = (await res.json()) as {
    results: Array<{ type: string; error?: { message: string }; response?: { result?: { cols: Array<{ name: string }>; rows: HranaValue[][] } } }>;
  };
  const first = body.results[0];
  if (first.type === "error") throw new Error(`Turso: ${first.error?.message}`);
  const result = first.response?.result;
  if (!result) return [];
  return result.rows.map((row) => Object.fromEntries(result.cols.map((c, i) => [c.name, fromHrana(row[i])])));
}

// ── Canvas (live, GET only) ──────────────────────────────────────────────
const MAX_CHARS = 60_000;

async function canvasGet(path: string, params: Record<string, string> = {}): Promise<unknown> {
  const base = process.env.CANVAS_BASE_URL;
  const token = process.env.CANVAS_BEARER_TOKEN;
  if (!base || !token) throw new Error("Missing CANVAS_BASE_URL / CANVAS_BEARER_TOKEN");
  const clean = path.replace(/^\/?(api\/v1)?\/?/, "");
  if (clean.includes("..") || /^https?:/i.test(clean)) throw new Error("Invalid path");
  const url = new URL(`${base}/api/v1/${clean}`);
  url.searchParams.set("per_page", "50");
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (res.status === 401) throw new Error("Canvas rejected the token (401). It may be expired or revoked.");
  if (!res.ok) throw new Error(`Canvas API error ${res.status} at /${clean}`);
  return res.json();
}

export function htmlToText(html: string | null | undefined): string {
  if (!html) return "";
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function out(data: unknown): string {
  const s = typeof data === "string" ? data : JSON.stringify(data, null, 1);
  return s.length > MAX_CHARS ? s.slice(0, MAX_CHARS) + "\n…[truncated]" : s;
}

const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

// ── Tool definitions ─────────────────────────────────────────────────────
type Args = Record<string, unknown>;
type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (a: Args) => Promise<unknown>;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const num = (v: unknown, d: number) => (typeof v === "number" && isFinite(v) ? v : d);

/** Resolve a course name/code fragment or Canvas id to a Canvas course id. */
async function resolveCourse(course: string | undefined): Promise<string | undefined> {
  if (!course) return undefined;
  if (/^\d+$/.test(course)) return course;
  const like = `%${course}%`;
  const rows = await q(
    `SELECT canvas_id FROM courses WHERE name LIKE ? OR course_code LIKE ? ORDER BY last_seen_at DESC LIMIT 1`,
    [like, like],
  );
  if (!rows.length) throw new Error(`No course matches "${course}". Call list_courses first.`);
  return String(rows[0].canvas_id);
}

const courseArg = {
  type: "string",
  description: "Course name fragment, course code (e.g. BT1205) or Canvas course id. Optional.",
};

export const TOOLS: Tool[] = [
  {
    name: "list_courses",
    description: "List Márton's Canvas courses (Canvas id, name, code, term) from the synced database.",
    inputSchema: { type: "object", properties: {} },
    run: () => q(`SELECT canvas_id, name, course_code, term, last_seen_at FROM courses ORDER BY name`),
  },
  {
    name: "get_tasks",
    description:
      "Assignments and module items synced from Canvas, with due dates and done state. " +
      "Defaults to open tasks due in the next 14 days plus undated open tasks.",
    inputSchema: {
      type: "object",
      properties: {
        course: courseArg,
        days_ahead: { type: "number", description: "Due-date window in days from now (default 14)." },
        include_completed: { type: "boolean", description: "Include tasks marked done (default false)." },
        include_overdue: { type: "boolean", description: "Include open tasks already past due (default true)." },
        include_info: { type: "boolean", description: "Include items classified as info/resources, not tasks (default false)." },
      },
    },
    run: async (a) => {
      const cid = await resolveCourse(str(a.course));
      const where: string[] = [];
      const args: InValue[] = [];
      if (cid) { where.push("t.course_canvas_id = ?"); args.push(cid); }
      if (!a.include_completed) where.push("t.completed_at IS NULL");
      if (!a.include_info) where.push("t.classification != 'info'");
      const upper = daysFromNow(num(a.days_ahead, 14));
      if (a.include_overdue === false) {
        where.push("(t.due_at IS NULL OR (t.due_at >= ? AND t.due_at <= ?))");
        args.push(new Date().toISOString(), upper);
      } else {
        where.push("(t.due_at IS NULL OR t.due_at <= ?)");
        args.push(upper);
      }
      return q(
        `SELECT t.title, c.name AS course, t.item_type, t.due_at, t.deadline_source,
                t.completed_at, t.classification, t.points_possible, t.url
           FROM tasks t LEFT JOIN courses c ON c.canvas_id = t.course_canvas_id
          WHERE ${where.join(" AND ")}
          ORDER BY t.due_at IS NULL, t.due_at LIMIT 200`,
        args,
      );
    },
  },
  {
    name: "get_readings",
    description: "Readings extracted from course manuals/pages, per lecture/week, with lecture dates and done state.",
    inputSchema: {
      type: "object",
      properties: {
        course: courseArg,
        week_number: { type: "number", description: "Filter to one week number. Optional." },
        include_completed: { type: "boolean", description: "Include readings marked done (default true)." },
      },
    },
    run: async (a) => {
      const cid = await resolveCourse(str(a.course));
      const where: string[] = ["1=1"];
      const args: InValue[] = [];
      if (cid) { where.push("course_canvas_id = ?"); args.push(cid); }
      if (typeof a.week_number === "number") { where.push("week_number = ?"); args.push(a.week_number); }
      if (a.include_completed === false) where.push("completed_at IS NULL");
      return q(
        `SELECT course_name, lecture_label, week_number, lecture_slot, lecture_date,
                reading_text, detail, completed_at, source_page_url
           FROM reading_items WHERE ${where.join(" AND ")}
          ORDER BY course_name, lecture_date IS NULL, lecture_date, week_number, lecture_label LIMIT 300`,
        args,
      );
    },
  },
  {
    name: "get_timetable",
    description: "Lectures, workshops and other calendar events (Canvas calendar + MyTimetable iCal) in a date window.",
    inputSchema: {
      type: "object",
      properties: {
        course: courseArg,
        from_days: { type: "number", description: "Window start, days from now (default 0; negative = past)." },
        to_days: { type: "number", description: "Window end, days from now (default 7)." },
      },
    },
    run: async (a) => {
      const cid = await resolveCourse(str(a.course));
      const args: InValue[] = [daysFromNow(num(a.from_days, 0) - 0.5), daysFromNow(num(a.to_days, 7))];
      let extra = "";
      if (cid) { extra = " AND course_canvas_id = ?"; args.push(cid); }
      return q(
        `SELECT title, course_name, start_at, end_at, location, event_type, source
           FROM timetable_events WHERE start_at >= ? AND start_at <= ?${extra}
          ORDER BY start_at LIMIT 200`,
        args,
      );
    },
  },
  {
    name: "sync_status",
    description: "When the Canvas sync last ran and whether it succeeded. Use to judge how fresh the DB data is.",
    inputSchema: { type: "object", properties: {} },
    run: () => q(`SELECT status, tasks_upserted, courses_processed, error_message, started_at, finished_at
                    FROM sync_log ORDER BY id DESC LIMIT 5`),
  },
  {
    name: "get_announcements",
    description: "Live from Canvas: recent course announcements as plain text.",
    inputSchema: {
      type: "object",
      properties: {
        course: courseArg,
        days_back: { type: "number", description: "How far back to look (default 21)." },
      },
    },
    run: async (a) => {
      const cid = await resolveCourse(str(a.course));
      const ids = cid
        ? [cid]
        : (await q(`SELECT canvas_id FROM courses`)).map((r) => String(r.canvas_id));
      if (!ids.length) return [];
      const params: Record<string, string> = {
        start_date: daysFromNow(-num(a.days_back, 21)),
        end_date: daysFromNow(1),
        active_only: "true",
      };
      const qs = new URLSearchParams(params);
      ids.forEach((id) => qs.append("context_codes[]", `course_${id}`));
      const list = (await canvasGet(`announcements?${qs.toString()}`)) as Array<Record<string, unknown>>;
      return list.map((x) => ({
        title: x.title,
        course_id: String(x.context_code ?? "").replace("course_", ""),
        posted_at: x.posted_at,
        author: (x.author as Record<string, unknown> | undefined)?.display_name,
        url: x.html_url,
        text: htmlToText(x.message as string),
      }));
    },
  },
  {
    name: "get_page",
    description:
      "Live from Canvas: the full text of a course page (e.g. a course manual or week overview). " +
      "Pass page_url (the slug after /pages/ in a Canvas link), or omit it to get the course front page. " +
      "Use list_pages to discover slugs.",
    inputSchema: {
      type: "object",
      properties: { course: { ...courseArg, description: "Course (required)." }, page_url: { type: "string" } },
      required: ["course"],
    },
    run: async (a) => {
      const cid = await resolveCourse(str(a.course));
      const slug = str(a.page_url);
      const page = (await canvasGet(
        slug ? `courses/${cid}/pages/${encodeURIComponent(slug)}` : `courses/${cid}/front_page`,
      )) as Record<string, unknown>;
      return { title: page.title, updated_at: page.updated_at, url: page.html_url, text: htmlToText(page.body as string) };
    },
  },
  {
    name: "list_pages",
    description: "Live from Canvas: list a course's pages (title, slug, last update). Optional search term.",
    inputSchema: {
      type: "object",
      properties: { course: { ...courseArg, description: "Course (required)." }, search: { type: "string" } },
      required: ["course"],
    },
    run: async (a) => {
      const cid = await resolveCourse(str(a.course));
      const params: Record<string, string> = { sort: "updated_at", order: "desc" };
      const s = str(a.search);
      if (s) params.search_term = s;
      const list = (await canvasGet(`courses/${cid}/pages`, params)) as Array<Record<string, unknown>>;
      return list.map((p) => ({ title: p.title, page_url: p.url, updated_at: p.updated_at }));
    },
  },
  {
    name: "get_modules",
    description: "Live from Canvas: a course's modules with their items (titles, types, links). Good for 'what is in week N'.",
    inputSchema: {
      type: "object",
      properties: { course: { ...courseArg, description: "Course (required)." } },
      required: ["course"],
    },
    run: async (a) => {
      const cid = await resolveCourse(str(a.course));
      const mods = (await canvasGet(`courses/${cid}/modules`, { include: "items" })) as Array<Record<string, unknown>>;
      return mods.map((m) => ({
        name: m.name,
        items: ((m.items as Array<Record<string, unknown>>) ?? []).map((i) => ({
          title: i.title, type: i.type, page_url: i.page_url, url: i.html_url,
        })),
      }));
    },
  },
  {
    name: "canvas_get",
    description:
      "Live, read-only escape hatch: GET any Canvas REST API v1 path, e.g. 'courses/123/assignments/456', " +
      "'courses/123/files', 'courses/123/discussion_topics'. Use only when the other tools do not cover it.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Path after /api/v1/, may include a query string." },
      },
      required: ["path"],
    },
    run: async (a) => {
      const p = str(a.path);
      if (!p) throw new Error("path required");
      return canvasGet(p);
    },
  },
];

export async function callTool(name: string, args: Args): Promise<string> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) throw new Error(`Unknown tool: ${name}`);
  return out(await tool.run(args ?? {}));
}
