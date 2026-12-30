import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { pushRoundInvites } from "@/lib/notifications/roundPushes";
import { pushFriendRoundStarted } from "@/lib/notifications/friendRoundPushes";
import { attestReady, createSharedRound, myLiveSharedRound, scorekeeperReady, type Result } from "@/lib/platform/sharedRoundsServer";
import { validAttestPairs } from "@/lib/platform/playAttest";
import { ballAttestPairs, playBallSides } from "@/lib/platform/playSharedBall";
import type { PersonalRoundSetup } from "@/lib/platform/personalRound";

const reply = <T,>(result: Result<T>, value: (v: T) => object) => result.ok ? NextResponse.json({ ok: true, ...value(result.value) })
  : NextResponse.json({ ok: false, code: result.code, message: result.message }, { status: result.code === "not_installed" ? 503 : result.code === "refused" ? 400 : 500 });

/** GET: my live shared round (to pick it up on this phone). POST { setup, invites }: start a shared round (invites,
 *  a join code or guests; guests and player stats need supabase/shared_round_scorekeeper.sql). */
export async function GET() {
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  // attestReady: whether Play attesting is set up (Round Setup → Group shows the Attest switch only then).
  const [live, ready] = await Promise.all([myLiveSharedRound(user.id), attestReady()]);
  return reply(live, (id) => ({ id, attestReady: ready }));
}

export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  const body = await request.json().catch(() => null) as { setup?: PersonalRoundSetup; invites?: unknown } | null;
  const invites = Array.isArray(body?.invites) ? body.invites.filter((v): v is string => typeof v === "string") : [];
  if (!body?.setup?.course?.par) return NextResponse.json({ ok: false, code: "bad_request" }, { status: 400 });
  if ((body.setup.guests?.length || body.setup.playerStats) && !(await scorekeeperReady()))
    return NextResponse.json({ ok: false, code: "not_installed", message: "Guests and player stats need the database update (supabase/shared_round_scorekeeper.sql). Remove them to start." }, { status: 503 });
  // Attest pairs (owner 2026-12-07): two app players in the round each, one pair per person, Everyone scoring only.
  if (body.setup.attestPairs?.length) {
    try { body.setup.attestPairs = validAttestPairs(body.setup.attestPairs, [user.id, ...invites]); }
    catch (error) { return NextResponse.json({ ok: false, code: "refused", message: error instanceof Error ? error.message : "Check the attest pairs." }, { status: 400 }); }
    if (body.setup.scoring !== "everyone") return NextResponse.json({ ok: false, code: "refused", message: "Attesting needs everyone scoring." }, { status: 400 });
    if (!(await attestReady())) return NextResponse.json({ ok: false, code: "not_installed", message: "Attesting needs the database update (supabase/shared_round_attest.sql). Turn attesting off to start." }, { status: 503 });
  }
  // A shared ball: attesting is side against side, and nobody has been handed a score yet.
  delete body.setup.sideEditors;
  const everyone = [user.id, ...invites].map((profileId, position) => ({ profileId, name: "", position, status: "joined" as const }));
  const sides = playBallSides({ host: user.id, players: everyone, setup: body.setup });
  if (sides) body.setup.attestPairs = ballAttestPairs(sides, body.setup.attestPairs);
  const created = await createSharedRound(user.id, body.setup, invites);
  if (created.ok) { pushRoundInvites(user.id, invites, body.setup.course.name); pushFriendRoundStarted(user.id); }
  return reply(created, (id) => ({ id }));
}
