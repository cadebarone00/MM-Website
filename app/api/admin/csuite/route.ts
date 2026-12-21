import { NextResponse } from "next/server";
import { requireCsuiteOwner } from "@/lib/csuite/requireCsuiteOwner";
import { actOnQueueItem, loadBoard, setChecklistItem, setReleaseConfirmed } from "@/lib/csuite/csuiteServer";

/**
 * HQ → Approvals (docs/superpowers/specs/2026-12-21-ai-csuite-design.md sections 7 and 9). Cade and Cam only:
 * other admins get 404 so the page doesn't exist for them.
 *   GET   today's agents, the waiting queue, history, QC checklist, latest release lines
 *   POST  { op: "queue", id, seenUpdatedAt, action: { type, note?, body? } }
 *         { op: "check", slug, done, note? }
 *         { op: "confirm_release", releaseId, sha, confirmed }
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };
const str = (v: unknown) => (typeof v === "string" ? v : "");

async function owner() {
  const check = await requireCsuiteOwner();
  if (check.status === "signed-out") return { error: NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401, headers }) };
  if (check.status === "forbidden") return { error: NextResponse.json({ ok: false, error: "Not found." }, { status: 404, headers }) };
  return { userId: check.userId };
}

export async function GET() {
  const who = await owner();
  if ("error" in who) return who.error;
  return NextResponse.json({ ok: true, board: await loadBoard() }, { headers });
}

export async function POST(request: Request) {
  const who = await owner();
  if ("error" in who) return who.error;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, error: "Send JSON." }, { status: 400, headers });

  if (body.op === "queue") {
    const action = (body.action ?? {}) as Record<string, unknown>;
    const type = str(action.type);
    if (!["claim", "approve", "send_back", "edit"].includes(type)) return NextResponse.json({ ok: false, error: "Unknown action." }, { status: 400, headers });
    const result = await actOnQueueItem(str(body.id), { type: type as "claim", actor: who.userId, note: str(action.note) || undefined, body: typeof action.body === "string" ? action.body : undefined }, str(body.seenUpdatedAt) || undefined);
    return result.ok ? NextResponse.json({ ok: true }, { headers }) : NextResponse.json({ ok: false, error: result.reason }, { status: 409, headers });
  }
  if (body.op === "check") {
    const ok = await setChecklistItem(str(body.slug), body.done === true, str(body.note).trim() || null, who.userId);
    return ok ? NextResponse.json({ ok: true }, { headers }) : NextResponse.json({ ok: false, error: "That checklist item wasn't found." }, { status: 404, headers });
  }
  if (body.op === "confirm_release") {
    const ok = await setReleaseConfirmed(str(body.releaseId), str(body.sha), body.confirmed === true, who.userId);
    return ok ? NextResponse.json({ ok: true }, { headers }) : NextResponse.json({ ok: false, error: "Couldn't save that tick." }, { status: 500, headers });
  }
  return NextResponse.json({ ok: false, error: "Unknown request." }, { status: 400, headers });
}
