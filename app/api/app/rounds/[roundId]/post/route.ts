import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { loadRoundPost, setRoundPost } from "@/lib/platform/roundPostsServer";
import { parseSettingsChange } from "@/lib/platform/liveRoundSettings";

const headers = { "Cache-Control": "no-store" };

/**
 * A saved round's page (round posts, spec 2026-12-07 reactions + comments §5b): the live round page for a finished round.
 *   GET                                   its comments key and the owner's switches (null = not allowed / not found)
 *   PATCH { private?, engagement?, deleteAll? }  owner only: Private round; Comments & reactions on / off (deleteAll with off = delete them all)
 */
async function me(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  return current.status === "ok" ? current.profile.profileId : null;
}

export async function GET(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see this round." }, { status: 401, headers });
  const post = await loadRoundPost(viewer, (await params).roundId, new URL(request.url).searchParams.get("owner")).catch(() => null);
  return post ? NextResponse.json({ ok: true, data: post }, { headers }) : NextResponse.json({ ok: false, error: "This round isn't available." }, { status: 404, headers });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ roundId: string }> }) {
  const viewer = await me(request);
  if (!viewer) return NextResponse.json({ ok: false, code: "signed_out", error: "Log in first." }, { status: 401, headers });
  const change = parseSettingsChange(await request.json().catch(() => null));
  const result = change ? await setRoundPost(viewer, (await params).roundId, change) : "refused";
  if (result === "ok") return NextResponse.json({ ok: true, data: null }, { headers });
  const status = result === "refused" ? 403 : result === "not_installed" ? 503 : 500;
  const error = result === "refused" ? "Only you can change your round." : result === "not_installed" ? "Round settings aren't switched on yet." : "Couldn't save that. Try again.";
  return NextResponse.json({ ok: false, error }, { status, headers });
}
