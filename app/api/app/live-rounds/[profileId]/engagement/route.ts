import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { notifyLiveTalk } from "@/lib/platform/liveSignalServer";
import { comment, deleteComment, loadEngagement, react, reportComment, type EngagementResult } from "@/lib/platform/liveRoundEngagementServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY = /^(play|trip|tourney|league|saved):[A-Za-z0-9:_-]{1,190}$/;
const headers = { "Cache-Control": "no-store" };

/**
 * Live round reactions + comments (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md).
 *   GET  ?key=<round key>                          reactions + comments on that round of this player's, as I may see them
 *   POST { action: "react", key, target, emoji }   emoji null = take mine back
 *   POST { action: "comment", key, body }          1–280 characters
 *   POST { action: "delete" | "report", id }       delete: my own, or any on my round; report: like Messages
 * Every call checks who may join in (watch rules + blocks + the golfer's setting) on the server.
 */
async function me(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  return current.status === "ok" ? current.profile.profileId : null;
}
const signedOut = () => NextResponse.json({ ok: false, code: "signed_out", error: "Log in to join in." }, { status: 401, headers });
const bad = () => NextResponse.json({ ok: false, error: "Bad request." }, { status: 400, headers });
function reply<T>(result: EngagementResult<T>, data: (value: T) => unknown) {
  if (result.ok) return NextResponse.json({ ok: true, data: data(result.value) }, { headers });
  const status = result.code === "refused" ? 403 : result.code === "not_installed" ? 503 : 500;
  const error = result.code === "refused" ? result.message ?? "Not allowed." : result.code === "not_installed" ? "Reactions and comments aren't switched on yet." : "Couldn't save that. Try again.";
  return NextResponse.json({ ok: false, error }, { status, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return signedOut();
  const { profileId } = await params;
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!UUID.test(profileId) || !KEY.test(key)) return bad();
  return reply(await loadEngagement(viewer, profileId, key), (value) => value);
}

export async function POST(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return signedOut();
  const { profileId } = await params;
  const body = await request.json().catch(() => null) as { action?: unknown; key?: unknown; target?: unknown; emoji?: unknown; body?: unknown; id?: unknown } | null;
  if (!UUID.test(profileId) || !body) return bad();
  const key = typeof body.key === "string" && KEY.test(body.key) ? body.key : null;
  // Everyone else looking at this round's reactions + comments looks again now (docs/architecture/scaling.md).
  const told = <T,>(result: EngagementResult<T>) => { if (result.ok) notifyLiveTalk(profileId); return reply(result, () => null); };
  switch (body.action) {
    case "react": return key ? told(await react(viewer, profileId, key, body.target, body.emoji ?? null)) : bad();
    case "comment": return key ? told(await comment(viewer, profileId, key, body.body)) : bad();
    case "delete": return told(await deleteComment(viewer, profileId, body.id));
    case "report": return reply(await reportComment(viewer, profileId, body.id), () => null);
    default: return bad();
  }
}
