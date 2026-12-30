import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { personalRound, type PersonalRoundSetup } from "@/lib/platform/personalRound";
import { PlayerRoundSaveError, playerRoundSaveCode } from "@/lib/platform/playerRoundSaveError";
import { personalCardComplete } from "@/lib/platform/personalCardComplete";
import { saveMyPlayerRound } from "@/lib/platform/playerRoundsServer";
import type { PlayerRound, ScoredCard } from "@/lib/platform/playerRounds";
import { submitSharedCard } from "@/lib/platform/sharedRoundsServer";
import { loadSharedRound, saveMembersRounds, saveRoundMoney, saveSideCard } from "@/lib/platform/sharedRoundSave";
import { playBallSides, savedSideStrokes, withSideHoles, type PlaySide } from "@/lib/platform/playSharedBall";
import { sideCard } from "@/lib/platform/sharedRoundCards";
import { sideName } from "@/lib/platform/sharedBall";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { pushPlayIslands } from "@/lib/notifications/playIslandPushServer";
import { notifyPlayRoundChanged } from "@/lib/platform/liveSignalServer";
import { pushFriendRoundFinished } from "@/lib/notifications/friendRoundPushes";
import { attestCheck, attestProblem } from "@/lib/platform/playAttest";
import { attachShots } from "@/lib/platform/roundShotsApi";
import { listRoundShots } from "@/lib/platform/roundShotsServer";

/**
 * Play a round → Submit & Save: saves the signed-in player's own card (player_rounds, source "personal"). In a shared
 * round `startedAt` is the round's id, so each card saves once. The host keeps score there (owner request 2026-11-21):
 * the host's submit also saves every joined player's round from the scores in the round (the host attests, like a
 * League group card), then ends the round. Guests are never saved. In an Everyone round (setup.scoring "everyone",
 * owner 2026-11-30) each player submits only their own card; the round ends with the last card or the host's Finish round.
 */
export async function POST(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  let round: PlayerRound;
  let startedAt = "";
  let body: { setup: PersonalRoundSetup; card: ScoredCard; startedAt: string };
  try {
    body = await request.json() as { setup: PersonalRoundSetup; card: ScoredCard; startedAt: string };
    if (typeof body?.startedAt !== "string" || !body.setup?.course?.par || !Array.isArray(body.card?.strokes)) throw new Error("Missing round data.");
    if (!personalCardComplete(body.setup, body.card)) throw new Error("Enter every score and required stat before submitting.");
    round = personalRound(user.id, body.setup, body.card, body.startedAt);
    startedAt = body.startedAt;
  } catch (error) {
    return NextResponse.json({ ok: false, code: "bad_round", message: error instanceof Error ? error.message : "Bad round." }, { status: 400 });
  }
  try {
    const shared = await loadSharedRound(user.id, startedAt);
    // A shared ball (Scramble, Alternate Shot, Chapman): one submit saves the side's one score for every partner.
    const sides = shared && shared.status === "live" ? playBallSides(shared) : null;
    if (shared && sides) return await submitShared(user.id, shared, sides);
    // Attesting (owner 2026-12-07): my card and my partner's must match on every hole, both ways, before anything saves.
    if (shared?.setup.scoring === "everyone") {
      const check = attestCheck(shared, user.id, body.card.strokes);
      const partnerName = shared.players.find((p) => p.profileId === check?.partner)?.name ?? "your partner";
      const problem = attestProblem(check, partnerName);
      if (problem) return NextResponse.json({ ok: false, code: "attest_mismatch", message: problem }, { status: 409 });
    }
    // GPS scoring (plan 3): my dropped shots ride into the saved round. Never blocks the submit: any failure saves without shots.
    if (shared) round = { ...round, holes: await withMyShots(user.id, startedAt, round.holes) };
    const saved = await saveMyPlayerRound(user.id, round, null);
    // Friends' live rounds: "finished" for me (and, for a scorekeeper's round, everyone whose card it saves).
    const finished = (profileId: string) => {
      const holes = shared?.holes.filter((h) => h.profileId === profileId && h.strokes !== null) ?? [];
      pushFriendRoundFinished(profileId, shared ? { kind: "play", sourceId: shared.id, course: shared.setup.course.name, strokes: holes.map((h) => h.strokes!), pars: holes.map((h) => shared.setup.course.par[h.hole - 1] ?? 4) } : undefined);
    };
    finished(user.id);
    if (shared && shared.setup.scoring !== "everyone" && shared.host === user.id) for (const p of shared.players) if (p.status === "joined" && p.profileId !== user.id && !p.submittedAt) finished(p.profileId);
    if (shared?.setup.scoring === "everyone") {
      const marked = await submitSharedCard(user.id, startedAt);
      if (!marked.ok) console.error("Marking a shared round card submitted failed:", marked.code);
      // The last card ended the round: save everyone's game money (Profile → Stats P&L).
      if (marked.ok && marked.value) { const ended = await loadSharedRound(user.id, startedAt); if (ended) await saveRoundMoney(ended); }
      if (marked.ok) { pushPlayIslands(startedAt); notifyPlayRoundChanged(startedAt); }
      return NextResponse.json({ ok: true, round: saved.round, members: [], ended: marked.ok && marked.value });
    }
    const members = await saveMembersRounds(user.id, startedAt);
    if (shared) { pushPlayIslands(startedAt); notifyPlayRoundChanged(startedAt); }
    return NextResponse.json({ ok: true, round: saved.round, members });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Personal round save failed:", message);
    // Until supabase/player_rounds.sql is run, the save function doesn't exist yet.
    const notInstalled = error instanceof PlayerRoundSaveError && playerRoundSaveCode(error.databaseCode) === "not_installed";
    return NextResponse.json({ ok: false, code: notInstalled ? "not_installed" : "failed" }, { status: notInstalled ? 503 : 500 });
  }
}

/** Submit & Save in a shared-ball round. Everyone scoring: the side's editor submits for the side. Scorekeeper: the host, for all. */
async function submitShared(me: string, shared: SharedRound, sides: PlaySide[]) {
  const refuse = (code: string, message: string, status = 409) => NextResponse.json({ ok: false, code, message }, { status });
  const everyone = shared.setup.scoring === "everyone";
  const mine = sides.find((s) => s.players.some((p) => p.id === me)) ?? null;
  if (!mine || mine.editorId !== me) return refuse("attest_mismatch", "Only the player keeping your side's score can submit it.", 403);
  for (const side of everyone ? sides.filter((s) => s.editorId === me) : sides) {
    if (!sideCard(shared.setup, savedSideStrokes(shared, side))) return refuse("attest_mismatch", `${sideName(side.players.map((p) => p.name))} still need a score on every hole.`);
  }
  const check = attestCheck(withSideHoles(shared, sides), mine.id, savedSideStrokes(shared, mine));
  const problem = everyone ? attestProblem(check, sideName(sides.find((s) => s.id === check?.partner)?.players.map((p) => p.name) ?? ["the other side"])) : null;
  if (problem) return refuse("attest_mismatch", problem);
  // Every partner's card is saved before anyone is marked submitted, so if one fails nothing closes and it can be sent again.
  const partners = everyone ? mine.players.filter((p) => !p.guest && p.joined && !p.submitted && p.id !== me) : [];
  const [round, ...theirs] = await Promise.all([me, ...partners.map((p) => p.id)].map((id) => saveSideCard(shared, mine, id)));
  if (!round || theirs.some((r) => !r)) return NextResponse.json({ ok: false, code: "failed" }, { status: 500 });
  const finished = (profileId: string) => { const holes = round.holes; pushFriendRoundFinished(profileId, { kind: "play", sourceId: shared.id, course: shared.setup.course.name, strokes: holes.map((h) => h.strokes), pars: holes.map((h) => h.par) }); };
  finished(me);
  if (!everyone) {
    const members = await saveMembersRounds(me, shared.id);
    for (const p of shared.players) if (p.status === "joined" && p.profileId !== me && !p.submittedAt) finished(p.profileId);
    pushPlayIslands(shared.id); notifyPlayRoundChanged(shared.id);
    return NextResponse.json({ ok: true, round, members });
  }
  const members = partners.map((p) => ({ name: p.name, saved: true }));
  let ended = false;
  for (const id of [...partners.map((p) => p.id), me]) {
    if (id !== me) finished(id);
    const marked = await submitSharedCard(id, shared.id);
    if (!marked.ok) console.error("Marking a shared round card submitted failed:", marked.code); else ended = marked.value;
  }
  if (ended) await saveRoundMoney(shared);
  pushPlayIslands(shared.id); notifyPlayRoundChanged(shared.id);
  return NextResponse.json({ ok: true, round, members, ended });
}

/** The card with my saved GPS shots attached; the card unchanged when shots aren't set up or fail to load. */
async function withMyShots(profileId: string, roundId: string, holes: PlayerRound["holes"]): Promise<PlayerRound["holes"]> {
  try {
    const shots = await listRoundShots(profileId, "play", roundId);
    return shots === "not_set_up" ? holes : attachShots(holes, shots);
  } catch (error) {
    console.error("Loading GPS shots for the saved round failed:", error instanceof Error ? error.message : error);
    return holes;
  }
}

/** Room for the Predict odds refresh that runs after the reply (lib/platform/predictOddsServer.ts; owner 2026-12-07). */
export const maxDuration = 120; // Predict odds wait up to a minute after the reply (owner 2026-12-16); waiting uses no CPU
