import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { parseSocialAction, type SocialAction } from "@/lib/platform/roundSocial";
import type { SocialResult } from "@/lib/platform/roundSocialCore";
import { changeRoundSocial, loadRoundSocial, roundSocialPeople, sendRound } from "@/lib/platform/roundSocialServer";
import { parseRecipients } from "@/lib/platform/roundSend";
import { notifyInbox } from "@/lib/platform/liveSignalServer";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY = /^(play|trip|tourney|league|saved):[A-Za-z0-9:_-]{1,190}$/;
const headers = { "Cache-Control": "no-store" };

/**
 * Round sheet top bar: Like + Follow Round (docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md).
 *   GET  ?key=<round key>                    { phase, mine, signedIn, likes, liked, follows, following }
 *   GET  ?key=&list=likes|follows            [{ profileId, name, username, photoUrl }] newest first
 *   POST { key, action: like|unlike|follow|unfollow }   the fresh state
 *   POST { key, action: "send", to: [profile ids] }       { sent, leftOut, social } (in-app send, owner 2026-12-24)
 * 400 bad, 401 signed_out (account needed), 403 refused (Private / not allowed / follow after submit), 503 not_installed.
 */
async function me(request: Request) {
  const current = await getCurrentProfileForRequest(request).catch(() => null);
  return current?.status === "ok" ? current.profile.profileId : null;
}
const bad = () => NextResponse.json({ ok: false, error: "Bad request." }, { status: 400, headers });
function reply<T>(result: SocialResult<T>, action?: SocialAction | "send") {
  if (result.ok) return NextResponse.json({ ok: true, data: result.value }, { headers });
  if (result.code === "signed_out") {
    const error = action === "send" ? "Create an account to send." : action === "like" || action === "unlike" ? "Create an account to like." : "Create an account to follow.";
    return NextResponse.json({ ok: false, code: "signed_out", error }, { status: 401, headers });
  }
  const status = result.code === "refused" ? 403 : result.code === "not_installed" ? 503 : 500;
  const error = result.code === "refused" ? result.message ?? "Not allowed." : result.code === "not_installed" ? "Likes and follows aren't switched on yet." : "Couldn't save that. Try again.";
  return NextResponse.json({ ok: false, code: result.code, error }, { status, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const query = new URL(request.url).searchParams;
  const key = query.get("key") ?? "";
  const list = query.get("list");
  if (!UUID.test(profileId) || !KEY.test(key) || (list !== null && list !== "likes" && list !== "follows")) return bad();
  const viewer = await me(request);
  return list ? reply(await roundSocialPeople(viewer, profileId, key, list)) : reply(await loadRoundSocial(viewer, profileId, key));
}

export async function POST(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const body = await request.json().catch(() => null) as { key?: unknown; action?: unknown; to?: unknown } | null;
  const key = typeof body?.key === "string" && KEY.test(body.key) ? body.key : null;
  if (body?.action === "send") {
    const viewer = await me(request);
    if (!viewer) return reply({ ok: false, code: "signed_out" }, "send");
    const to = parseRecipients(body.to, viewer);
    if (!UUID.test(profileId) || !key || !to) return bad();
    const result = await sendRound(viewer, profileId, key, to);
    // Their open Messages + my other screens look again, same as a typed message (no push in this part).
    if (result.ok && result.value.sentTo.length) { for (const id of result.value.sentTo) notifyInbox(id); notifyInbox(viewer); }
    return reply(result.ok ? { ok: true, value: { sent: result.value.sent, leftOut: result.value.leftOut, social: result.value.social } } : result, "send");
  }
  const action = parseSocialAction(body?.action);
  if (!UUID.test(profileId) || !key || !action) return bad();
  return reply(await changeRoundSocial(await me(request), profileId, key, action), action);
}
