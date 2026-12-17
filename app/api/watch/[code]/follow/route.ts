import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { parseFollowCode } from "@/lib/platform/liveFollows";
import { eventForCode, follow, followState, unfollow, type FollowState } from "@/lib/platform/liveFollowsServer";

/**
 * Balata Live → Follow (project_specs.md "Balata Live — Follow", owner 2026-12-16), by watch code, website + app.
 *   GET    → { ok, following, count, signedIn, member }
 *   POST   → follow (needs an account: signed out = 401 signed_out, nothing saved)
 *   DELETE → unfollow
 * 404 missing (no such / Private event), 401 signed_out, 403 member (it's my own event), 503 not_installed.
 */
const headers = { "Cache-Control": "no-store" };
const fail = (status: number, code: string, error: string) => NextResponse.json({ ok: false, code, error }, { status, headers });

async function handle(request: NextRequest, params: Promise<{ code: string }>, action: "get" | "follow" | "unfollow") {
  const code = parseFollowCode((await params).code);
  if (!code) return fail(404, "missing", "That event isn't on Balata Live.");
  const event = await eventForCode(code);
  if (event === "not_installed") return fail(503, "not_installed", "Following isn't switched on yet.");
  if (!event) return fail(404, "missing", "That event isn't on Balata Live.");
  const current = await getCurrentProfileForRequest(request).catch(() => null);
  const who = { profileId: current?.status === "ok" ? current.profile.profileId : null };
  const result = action === "get" ? await followState(event, who) : action === "follow" ? await follow(event, who) : await unfollow(event, who);
  if (result === "not_installed") return fail(503, "not_installed", "Following isn't switched on yet.");
  if (result === "signed_out") return fail(401, "signed_out", "Create an account to follow.");
  if (result === "member") return fail(403, "member", "It's your own event.");
  if (result === "failed") return fail(500, "failed", "Couldn't follow. Try again.");
  return NextResponse.json({ ok: true, ...(result as FollowState) }, { headers });
}

export const GET = (request: NextRequest, { params }: { params: Promise<{ code: string }> }) => handle(request, params, "get");
export const POST = (request: NextRequest, { params }: { params: Promise<{ code: string }> }) => handle(request, params, "follow");
export const DELETE = (request: NextRequest, { params }: { params: Promise<{ code: string }> }) => handle(request, params, "unfollow");
