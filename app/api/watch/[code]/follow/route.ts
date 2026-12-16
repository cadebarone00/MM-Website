import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { clientIp, isBrowserId, newBrowserId, parseFollowCode } from "@/lib/platform/liveFollows";
import { eventForCode, follow, followState, hashIp, unfollow, type FollowState } from "@/lib/platform/liveFollowsServer";

/**
 * Balata Live → Follow (project_specs.md "Balata Live — Follow", owner 2026-12-16), by watch code, website + app.
 *   GET    → { ok, following, count, signedIn, member }
 *   POST   → follow (signed in: my account; signed out: this browser, cookie `balata_follow`)
 *   DELETE → unfollow
 * 404 missing (no such / Private event), 403 member (it's my own event), 429 rate_limited, 503 not_installed.
 */
const COOKIE = "balata_follow";
const headers = { "Cache-Control": "no-store" };
const fail = (status: number, code: string, error: string) => NextResponse.json({ ok: false, code, error }, { status, headers });

async function who(request: NextRequest) {
  const current = await getCurrentProfileForRequest(request).catch(() => null);
  const cookie = request.cookies.get(COOKIE)?.value;
  return { profileId: current?.status === "ok" ? current.profile.profileId : null, browserId: isBrowserId(cookie) ? cookie : null };
}

async function handle(request: NextRequest, params: Promise<{ code: string }>, action: "get" | "follow" | "unfollow") {
  const code = parseFollowCode((await params).code);
  if (!code) return fail(404, "missing", "That event isn't on Balata Live.");
  const event = await eventForCode(code);
  if (event === "not_installed") return fail(503, "not_installed", "Following isn't switched on yet.");
  if (!event) return fail(404, "missing", "That event isn't on Balata Live.");
  const person = await who(request);
  // Signed out with no browser id yet: a new one, saved on this browser when they follow.
  const fresh = !person.profileId && !person.browserId && action === "follow" ? newBrowserId() : null;
  const asked = fresh ? { ...person, browserId: fresh } : person;
  const ip = clientIp(request.headers);
  const result = action === "get" ? await followState(event, asked) : action === "follow" ? await follow(event, asked, hashIp(ip)) : await unfollow(event, asked);
  if (result === "not_installed") return fail(503, "not_installed", "Following isn't switched on yet.");
  if (result === "member") return fail(403, "member", "It's your own event.");
  if (result === "rate_limited") return fail(429, "rate_limited", "Too many follows from here. Try again later.");
  if (result === "failed") return fail(500, "failed", "Couldn't follow. Try again.");
  const response = NextResponse.json({ ok: true, ...(result as FollowState) }, { headers });
  if (fresh) response.cookies.set(COOKIE, fresh, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 730 });
  return response;
}

export const GET = (request: NextRequest, { params }: { params: Promise<{ code: string }> }) => handle(request, params, "get");
export const POST = (request: NextRequest, { params }: { params: Promise<{ code: string }> }) => handle(request, params, "follow");
export const DELETE = (request: NextRequest, { params }: { params: Promise<{ code: string }> }) => handle(request, params, "unfollow");
