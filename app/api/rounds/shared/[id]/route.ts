import { roundCourseName, sendRoundInvites } from "@/lib/notifications/roundPushes";
import { pushFriendRoundStarted } from "@/lib/notifications/friendRoundPushes";
import { pushRoundAlerts } from "@/lib/notifications/roundAlertPushes";
import { pushRoundInviteAccepted } from "@/lib/notifications/acceptPushes";
import { NextResponse } from "next/server";
import { sharedRoundInviteCode } from "@/lib/platform/joinCodesServer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import * as rounds from "@/lib/platform/sharedRoundsServer";
import { profilePhotos } from "@/lib/profile/profilePhoto";
import { loadSharedRound, saveMembersRounds } from "@/lib/platform/sharedRoundSave";
import { validAttestPairs } from "@/lib/platform/playAttest";
import { handOver, saveSideScore } from "@/lib/platform/playSharedBallActions";
import { ballAttestPairs, playBallSides } from "@/lib/platform/playSharedBall";
import type { PersonalRoundSetup } from "@/lib/platform/personalRound";
import type { HoleInput } from "@/lib/platform/roundGames";
import type { ShotResult } from "@/lib/platform/playerRounds";
import { pushPlayIslands } from "@/lib/notifications/playIslandPushServer";
import { inBackground } from "@/lib/notifications/background";
import { notifyInvites, notifyPlayRoundChanged } from "@/lib/platform/liveSignalServer";

const status = (code: string) => code === "not_installed" ? 503 : code === "refused" ? 400 : 500;
async function signedIn() { return (await (await createSupabaseServerClient()).auth.getUser()).data.user; }

/** GET: the whole shared round (host and joined players only). Polled by every phone in the round. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await signedIn();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  const result = await rounds.getSharedRound(user.id, (await params).id);
  if (!result.ok) return NextResponse.json({ ok: false, code: result.code }, { status: status(result.code) });
  if (!result.value) return NextResponse.json({ ok: false, code: "not_in_round" }, { status: 404 });
  // The round's invite code, to share (none until supabase/join_codes.sql is run).
  const code = await sharedRoundInviteCode(user.id, (await params).id);
  // Each player's profile photo for the leaderboard circles (owner 2026-11-30); guests have none.
  const photos = await profilePhotos(result.value.players.map((p) => p.profileId));
  return NextResponse.json({ ok: true, round: result.value, me: user.id, inviteCode: code.ok ? code.value : null, photos }, { headers: { "Cache-Control": "no-store" } });
}

type Action =
  | { action: "strokes"; player: string; hole: number; strokes: number | null }
  | { action: "attest"; player: string; hole: number; strokes: number | null }
  | { action: "guestStrokes"; guest: string; hole: number; strokes: number | null }
  | { action: "stats"; hole: number; putts: number | null; fairway: ShotResult | null; green: ShotResult | null }
  | { action: "handOver"; side: string; to: string }
  | { action: "pick"; hole: number; pick: HoleInput }
  | { action: "invite" | "remove"; profileId: string }
  | { action: "setup"; setup: PersonalRoundSetup }
  | { action: "end" | "finish" | "join" | "decline" | "delete" | "leave" };

/** POST one change: strokes (host) / a guest's strokes (host) / my own stats, a game pick, join / decline an invite, or
 *  (host) invite / remove / change setup / end / delete (Cancel round → Delete round), or leave (a player drops out).
 *  The database checks who may do what. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await signedIn();
  if (!user) return NextResponse.json({ ok: false, code: "signed_out" }, { status: 401 });
  const id = (await params).id;
  const body = await request.json().catch(() => null) as Action | null;
  const isHole = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 18;
  const isStrokes = (n: unknown) => n === null || (Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 20);
  const isShot = (v: unknown): v is ShotResult | null => v === null || ["up", "left", "center", "right", "down"].includes(v as string);
  let result: rounds.Result<null> | null = null;
  // Scramble, Alternate Shot, Chapman: a side's one score, entered by one player (lib/platform/playSharedBall.ts).
  if (body && (body.action === "strokes" || body.action === "guestStrokes" || body.action === "attest" || body.action === "handOver")) {
    const shared = await loadSharedRound(user.id, id);
    const sides = shared && playBallSides(shared);
    if (shared && sides) {
      if (body.action === "handOver") result = await handOver(rounds, user.id, shared, sides, body.side, body.to);
      else if (isHole(body.hole) && isStrokes(body.strokes)) result = await saveSideScore(rounds, user.id, shared, sides, body);
      if (!result) return NextResponse.json({ ok: false, code: "bad_request" }, { status: 400 });
      if (result.ok) { pushPlayIslands(id); notifyPlayRoundChanged(id); }
      return result.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, code: result.code, message: result.message }, { status: status(result.code) });
    }
  }
  switch (body?.action) {
    case "strokes":
      if (isHole(body.hole) && isStrokes(body.strokes)) {
        result = await rounds.setSharedStrokes(user.id, id, body.player, body.hole, body.strokes);
        // Round alerts (2026-12-24): 59 / PR Watch, big plays … for the golfer whose hole this is (a guest has no account: nothing).
        if (result.ok) pushRoundAlerts(typeof body.player === "string" && body.player ? body.player : user.id, body.hole);
      }
      break;
    case "attest":
      // My copy of my attest partner's score (supabase/shared_round_attest.sql checks we're a pair).
      if (isHole(body.hole) && isStrokes(body.strokes) && typeof body.player === "string") result = await rounds.setAttestStrokes(user.id, id, body.player, body.hole, body.strokes);
      break;
    case "guestStrokes":
      if (isHole(body.hole) && isStrokes(body.strokes) && typeof body.guest === "string") result = await rounds.setGuestStrokes(user.id, id, body.guest, body.hole, body.strokes);
      break;
    case "stats":
      if (isHole(body.hole) && (body.putts === null || (Number.isInteger(body.putts) && body.putts >= 0 && body.putts <= 10)) && isShot(body.fairway) && isShot(body.green))
        result = await rounds.setSharedStats(user.id, id, body.hole, { putts: body.putts, fairway: body.fairway, green: body.green });
      break;
    case "pick": if (isHole(body.hole) && body.pick && typeof body.pick === "object") result = await rounds.setSharedPick(user.id, id, body.hole, body.pick); break;
    case "invite": {
      result = await rounds.inviteToSharedRound(user.id, id, body.profileId);
      if (result.ok) { const invitee = body.profileId; notifyInvites(invitee); inBackground(async () => sendRoundInvites(user.id, [invitee], await roundCourseName(id))); }
      break;
    }
    case "remove": result = await rounds.removeFromSharedRound(user.id, id, body.profileId); break;
    case "setup": {
      if (!body.setup?.course?.par) break;
      // Attest pairs stay valid when the host changes the setup (app players in the round, one pair each, Everyone scoring).
      if (body.setup.attestPairs?.length) {
        const shared = await loadSharedRound(user.id, id);
        const members = shared?.players.filter((p) => p.status === "invited" || p.status === "joined").map((p) => p.profileId) ?? [];
        try { body.setup.attestPairs = validAttestPairs(body.setup.attestPairs, members); }
        catch (error) { result = { ok: false, code: "refused", message: error instanceof Error ? error.message : "Check the attest pairs." }; break; }
        if (body.setup.scoring !== "everyone") { result = { ok: false, code: "refused", message: "Attesting needs everyone scoring." }; break; }
      }
      // Who keeps each side's shared score only changes with Hand Over, and its attesting stays side against side.
      const now = await loadSharedRound(user.id, id);
      if (now) {
        if (now.setup.sideEditors) body.setup.sideEditors = now.setup.sideEditors; else delete body.setup.sideEditors;
        const sides = playBallSides({ ...now, setup: body.setup });
        if (sides) body.setup.attestPairs = ballAttestPairs(sides, body.setup.attestPairs);
      }
      result = await rounds.updateSharedRound(user.id, id, body.setup, false);
      break;
    }
    case "end": result = await rounds.updateSharedRound(user.id, id, null, true); break;
    // Everyone round, host: Finish round saves the cards nobody submitted (complete ones) and ends it.
    case "finish": {
      const shared = await loadSharedRound(user.id, id);
      if (!shared || shared.host !== user.id) { result = { ok: false, code: "refused", message: "Only the host can finish the round." }; break; }
      await saveMembersRounds(user.id, id);
      result = { ok: true, value: null };
      break;
    }
    case "delete": result = await rounds.deleteSharedRound(user.id, id); break;
    case "leave": result = await rounds.leaveSharedRound(user.id, id); break;
    case "join": case "decline":
      result = await rounds.answerRoundInvite(user.id, id, body.action === "join");
      if (result.ok && body.action === "join") { pushFriendRoundStarted(user.id); pushRoundInviteAccepted(user.id, id); } // friends' live rounds + "accepted" to the host
      break;
  }
  if (result?.ok && body && ["strokes", "setup", "end", "finish", "delete", "leave", "remove"].includes(body.action)) pushPlayIslands(id);
  // Phones in the round (and friends watching) look again now instead of on a 4-second timer (docs/architecture/scaling.md).
  if (result?.ok) notifyPlayRoundChanged(id);
  if (!result) return NextResponse.json({ ok: false, code: "bad_request" }, { status: 400 });
  return result.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, code: result.code, message: result.message }, { status: status(result.code) });
}

/** Room for the Predict odds refresh that runs after the reply (lib/platform/predictOddsServer.ts; owner 2026-12-07). */
export const maxDuration = 60;
