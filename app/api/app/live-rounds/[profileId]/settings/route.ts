import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { myRoundSettings, setMyRoundSettings, type EngagementResult } from "@/lib/platform/liveRoundEngagementServer";
import { parseSettingsChange, type RoundSettings } from "@/lib/platform/liveRoundSettings";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY = /^(play|trip|tourney|league|saved):[A-Za-z0-9:_-]{1,190}$/;
const headers = { "Cache-Control": "no-store" };

/**
 * My own round's gear (project_specs.md "Round settings gear on my own LIVE round", owner 2026-12-08). Golfer only.
 *   GET   ?key=<round key>                                 { private, engagementOn }
 *   PATCH { key, private?, engagement?, deleteAll? }       deleteAll only with engagement false ("Turn off & delete")
 */
async function me(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  return current.status === "ok" ? current.profile.profileId : null;
}
const signedOut = () => NextResponse.json({ ok: false, code: "signed_out", error: "Log in first." }, { status: 401, headers });
const bad = () => NextResponse.json({ ok: false, error: "Bad request." }, { status: 400, headers });
function reply(result: EngagementResult<RoundSettings>) {
  if (result.ok) return NextResponse.json({ ok: true, data: result.value }, { headers });
  const status = result.code === "refused" ? 403 : result.code === "not_installed" ? 503 : 500;
  const error = result.code === "refused" ? result.message ?? "Not allowed." : result.code === "not_installed" ? "Round settings aren't switched on yet." : "Couldn't save that. Try again.";
  return NextResponse.json({ ok: false, error }, { status, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return signedOut();
  const { profileId } = await params;
  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!UUID.test(profileId) || !KEY.test(key)) return bad();
  return reply(await myRoundSettings(viewer, profileId, key));
}

export async function PATCH(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return signedOut();
  const { profileId } = await params;
  const body = await request.json().catch(() => null) as { key?: unknown } | null;
  const key = typeof body?.key === "string" && KEY.test(body.key) ? body.key : null;
  const change = parseSettingsChange(body);
  if (!UUID.test(profileId) || !key || !change) return bad();
  return reply(await setMyRoundSettings(viewer, profileId, key, change));
}
