/**
 * Minimal stateless MCP server (Streamable HTTP, JSON responses) so Claude
 * can read Canvas data as a custom connector.
 *
 * URL: https://<app>/api/mcp/<MCP_SECRET>
 * The secret in the path is the only auth: anyone with the full URL can
 * read the course data, so keep it private. Tools are read-only.
 */
import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { TOOLS, callTool } from "@/lib/mcp/tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PROTOCOL_VERSION = "2025-06-18";
const SUPPORTED = ["2025-06-18", "2025-03-26", "2024-11-05"];

function keyOk(key: string): boolean {
  const secret = process.env.MCP_SECRET;
  if (!secret || secret.length < 24) return false;
  const a = Buffer.from(key);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

type RpcReq = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

const ok = (id: RpcReq["id"], result: unknown) => ({ jsonrpc: "2.0", id, result });
const fail = (id: RpcReq["id"], code: number, message: string) => ({ jsonrpc: "2.0", id, error: { code, message } });

async function handleOne(msg: RpcReq) {
  const id = msg.id ?? null;
  switch (msg.method) {
    case "initialize": {
      const requested = String(msg.params?.protocolVersion ?? "");
      return ok(id, {
        protocolVersion: SUPPORTED.includes(requested) ? requested : PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "marton-canvas", version: "1.0.0" },
        instructions:
          "Márton's EUR Canvas (IBA, Erasmus University Rotterdam). DB tools (list_courses, get_tasks, " +
          "get_readings, get_timetable) read a daily sync; check sync_status if freshness matters. " +
          "Live tools (get_announcements, list_pages, get_page, get_modules, canvas_get) hit Canvas directly. " +
          "Course arguments accept a name fragment or course code like BT1205.",
      });
    }
    case "ping":
      return ok(id, {});
    case "tools/list":
      return ok(id, {
        tools: TOOLS.map(({ name, description, inputSchema }) => ({
          name, description, inputSchema, annotations: { readOnlyHint: true },
        })),
      });
    case "tools/call": {
      const name = String(msg.params?.name ?? "");
      const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
      try {
        const text = await callTool(name, args);
        return ok(id, { content: [{ type: "text", text }] });
      } catch (e) {
        const text = e instanceof Error ? e.message : String(e);
        console.error(`[mcp] ${name} failed:`, text);
        return ok(id, { content: [{ type: "text", text: `Error: ${text}` }], isError: true });
      }
    }
    case "resources/list":
      return ok(id, { resources: [] });
    case "prompts/list":
      return ok(id, { prompts: [] });
    default:
      return fail(id, -32601, `Method not found: ${msg.method}`);
  }
}

export async function POST(req: NextRequest, { params }: { params: { key: string } }) {
  if (!keyOk(params.key)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let body: unknown;
  try { body = await req.json(); }
  catch { return NextResponse.json(fail(null, -32700, "Parse error"), { status: 400 }); }

  const batch = Array.isArray(body);
  const msgs = (batch ? body : [body]) as RpcReq[];
  const responses = [];
  for (const m of msgs) {
    if (!m || typeof m.method !== "string") { responses.push(fail(null, -32600, "Invalid request")); continue; }
    if (m.id === undefined || m.method.startsWith("notifications/")) continue; // notification: no reply
    responses.push(await handleOne(m));
  }
  if (!responses.length) return new NextResponse(null, { status: 202 });
  return NextResponse.json(batch ? responses : responses[0], {
    headers: { "MCP-Protocol-Version": PROTOCOL_VERSION },
  });
}

// No server-initiated stream; tell clients so instead of hanging.
export async function GET(_req: NextRequest, { params }: { params: { key: string } }) {
  if (!keyOk(params.key)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}

export async function DELETE(_req: NextRequest, { params }: { params: { key: string } }) {
  if (!keyOk(params.key)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
