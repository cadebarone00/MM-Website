import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { addCodeTournamentRound, deleteCodeTournament, endCodeTournament, getCodeTournament, setCodeTournamentAttest, setCodeTournamentAttestationSetting, setCodeTournamentCut, setCodeTournamentLive, setCodeTournamentPublic, setCodeTournamentStrokes, setCodeTournamentTeeSheet, submitCodeTournamentCard } from "@/lib/platform/codeTournamentsServer";
import { attestAgrees, attestPairs, tourneyScorekeeperSeat, type TeeSheet } from "@/lib/platform/codeTournaments";
import { getCodeTournamentWithModes, setCodeTournamentScorekeepers, setCodeTournamentScoringMode, setCodeTournamentStrokesFor, submitCodeTournamentGroup } from "@/lib/platform/codeTournamentsServer";
import { liveSettingsFrom, liveSettingsFromBody } from "@/lib/platform/liveVisibility";
import { badRequest, cutFrom, reply, roundFrom, signedOut } from "@/lib/platform/codeTournamentsRequest";
import { markRoundScorerByKey } from "@/lib/platform/playerRoundsServer";
import { pushFriendRoundFinished, pushFriendRoundStarted } from "@/lib/notifications/friendRoundPushes";
import { pushRoundAlerts } from "@/lib/notifications/roundAlertPushes";
import { pushTourneyResults } from "@/lib/notifications/eventPushes";
import { notifyTourney, signalsAfter } from "@/lib/platform/liveSignalServer";

const whole = (n: unknown, min: number, max: number): n is number => Number.isInteger(n) && (n as number) >= min && (n as number) <= max;
/** A tee sheet as sent: up to 50 groups, each a "HH:MM" time (or "" = TBD), a starting hole and 1–6 player ids. */
function teeSheetFrom(value: unknown): TeeSheet | null {
  const groups = (value as { groups?: unknown } | null)?.groups;
  if (!Array.isArray(groups) || groups.length > 50) return null;
  const clean: TeeSheet["groups"] = [];
  for (const g of groups as { time?: unknown; hole?: unknown; players?: unknown }[]) {
    if (typeof g?.time !== "string" || !/^(([01]\d|2[0-3]):[0-5]\d)?$/.test(g.time) || !whole(g.hole, 1, 18)) return null;
    if (!Array.isArray(g.players) || g.players.length < 1 || g.players.length > 6 || !g.players.every((p) => typeof p === "string" && p.length <= 64)) return null;
    clean.push({ time: g.time, hole: g.hole, players: g.players as string[] });
  }
  return { groups: clean };
}

/** GET: the whole tournament (members only). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  // With each round's scoring mode on it (Scorekeeper rounds, supabase/tournament_scorekeeper.sql).
  const result = await getCodeTournamentWithModes(user.id, id);
  if (result.ok && !result.value) return NextResponse.json({ ok: false, code: "not_member" }, { status: 404 });
  // The organizer also gets the watch code (none until supabase/watch_codes.sql is run) and who can watch
  // (supabase/balata_live_visibility.sql; before it's run, the old Public / Private switch decides).
  if (result.ok && result.value?.organizer === user.id) {
    const service = createSupabaseServiceRoleClient();
    const live = await service.from("code_tournaments").select("watch_code, live_visibility, live_players_can_share").eq("id", id).maybeSingle();
    const data = (live.error ? (await service.from("code_tournaments").select("watch_code").eq("id", id).maybeSingle()).data : live.data) as { watch_code?: string; live_visibility?: string; live_players_can_share?: boolean } | null;
    if (data?.watch_code) result.value.watchCode = data.watch_code;
    const settings = liveSettingsFrom(data?.live_visibility, data?.live_players_can_share, result.value.isPublic ? "public" : "private");
    result.value.liveVisibility = settings.visibility;
    result.value.livePlayersCanShare = settings.playersCanShare;
  }
  return reply(result, (tournament) => ({ tournament }));
}

/**
 * POST { action }: "strokes" { round, hole, strokes (null clears) } · "attest" { round, player, hole, strokes } (the player I
 * keep score for this round) · "submit" { round } (my card, once my attester agrees) · "addRound" { setup, date }
 * "teeSheet" { round, teeSheet }, "cut" { cut (null = none) }, "public" { isPublic }, "visibility" { visibility, playersCanShare } and "end" (organizer only).
 */
async function savePOST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  const body = await request.json().catch(() => null) as { action?: string; round?: unknown; hole?: unknown; strokes?: unknown; setup?: unknown; date?: unknown; teeSheet?: unknown; cut?: unknown; isPublic?: unknown; player?: unknown; visibility?: unknown; playersCanShare?: unknown; required?: unknown; mode?: unknown } | null;
  switch (body?.action) {
    case "strokes":
      if (!whole(body.round, 1, 10) || !whole(body.hole, 1, 18) || !(body.strokes === null || whole(body.strokes, 1, 20))) return badRequest();
    {
      const saved = await setCodeTournamentStrokes(user.id, id, body.round, body.hole, body.strokes);
      if (saved.ok) { pushFriendRoundStarted(user.id); pushRoundAlerts(user.id, body.hole); } // friends' live rounds (first score = started; sent once) + round alerts
      return reply(saved, () => ({}));
    }
    // Scorekeeper rounds (owner 2026-12-30, docs/architecture/scoring-modes.md): the group's scorekeeper (the first
    // player of the tee sheet group) writes every card in the group, their own too, and submits them all at once.
    case "keeperStrokes": {
      if (!whole(body.round, 1, 10) || !whole(body.hole, 1, 18) || typeof body.player !== "string" || !(body.strokes === null || whole(body.strokes, 1, 20))) return badRequest();
      const t = await getCodeTournamentWithModes(user.id, id);
      if (!t.ok || !t.value) return reply(t.ok ? { ok: false, code: "refused", message: "You're not in this tournament." } : t, () => ({}));
      const seat = tourneyScorekeeperSeat(t.value, user.id, body.round);
      if (!seat) return reply({ ok: false, code: "refused", message: "This isn't a Scorekeeper round." }, () => ({}));
      if (!seat.iKeep) return reply({ ok: false, code: "refused", message: "Only your group's scorekeeper can enter scores." }, () => ({}));
      if (!seat.players.includes(body.player)) return reply({ ok: false, code: "refused", message: "That player isn't in your group." }, () => ({}));
      const saved = await setCodeTournamentStrokesFor(user.id, id, body.round, body.player, body.hole, body.strokes);
      if (saved.ok) { pushFriendRoundStarted(body.player); pushRoundAlerts(body.player, body.hole); }
      return reply(saved, () => ({}));
    }
    case "submitGroup": {
      if (!whole(body.round, 1, 10)) return badRequest();
      const t = await getCodeTournamentWithModes(user.id, id);
      if (!t.ok || !t.value) return reply(t.ok ? { ok: false, code: "refused", message: "You're not in this tournament." } : t, () => ({}));
      const seat = tourneyScorekeeperSeat(t.value, user.id, body.round);
      if (!seat) return reply({ ok: false, code: "refused", message: "This isn't a Scorekeeper round." }, () => ({}));
      if (!seat.iKeep) return reply({ ok: false, code: "refused", message: "Only your group's scorekeeper can submit the round." }, () => ({}));
      const submitted = await submitCodeTournamentGroup(user.id, id, body.round, seat.players);
      if (submitted.ok && submitted.value.status === "submitted") {
        for (const player of seat.players) pushFriendRoundFinished(player); // friends' live rounds
        // Each other player's saved round remembers who scored it, so they can appeal it (supabase/scored_round_appeals.sql).
        await Promise.all(seat.players.filter((player) => player !== user.id).map((player) => markRoundScorerByKey(player, "tourney", `tourney:${id}:${body.round}`, user.id)));
      }
      return reply(submitted, (result) => ({ result }));
    }
    case "scorekeepers": {
      const keepers = (body as { keepers?: unknown }).keepers;
      if (!whole(body.round, 1, 10) || !Array.isArray(keepers) || keepers.length > 50 || !keepers.every((id) => typeof id === "string" && id.length <= 64)) return badRequest();
      return reply(await setCodeTournamentScorekeepers(user.id, id, body.round, keepers as string[]), (saved) => ({ scorekeepers: saved }));
    }
    case "scoringMode": {
      if (!whole(body.round, 1, 10) || (body.mode !== "scorekeeper" && body.mode !== "individual" && body.mode !== "attesting")) return badRequest();
      return reply(await setCodeTournamentScoringMode(user.id, id, body.round, body.mode), (mode) => ({ mode }));
    }
    case "attest": {
      if (!whole(body.round, 1, 10) || !whole(body.hole, 1, 18) || typeof body.player !== "string" || !(body.strokes === null || whole(body.strokes, 1, 20))) return badRequest();
      // Only the player this round's tee sheet gives me to keep score for.
      const t = await getCodeTournament(user.id, id);
      if (!t.ok || !t.value) return reply(t.ok ? { ok: false, code: "refused", message: "You're not in this tournament." } : t, () => ({}));
      if (attestPairs(t.value, body.round).attesteeOf(user.id) !== body.player) return reply({ ok: false, code: "refused", message: "You don't keep score for that player this round." }, () => ({}));
      return reply(await setCodeTournamentAttest(user.id, id, body.round, body.player, body.hole, body.strokes, t.value), () => ({}));
    }
    case "submit": {
      if (!whole(body.round, 1, 10)) return badRequest();
      // The checked RPC locks the tournament, verifies this exact snapshot, then compares and submits atomically.
      const t = await getCodeTournament(user.id, id);
      if (!t.ok || !t.value) return reply(t.ok ? { ok: false, code: "refused", message: "You're not in this tournament." } : t, () => ({}));
      if (!t.value.attests) return reply({ ok: false, code: "not_installed" }, () => ({}));
      const attester = attestPairs(t.value, body.round).attesterOf(user.id);
      if (!attester && t.value.rounds.find(r => r.number === body.round)?.attestationRequired !== false) return reply({ ok: false, code: "refused", message: "An attester must be assigned before you can submit. Contact your organizer; group changes are only available before scoring starts." }, () => ({}));
      if (!attestAgrees(t.value, user.id, body.round)) return reply({ ok: false, code: "refused", message: "Your attester's scores don't match yours yet. Check the red holes on your card." }, () => ({}));
      const submitted = await submitCodeTournamentCard(user.id, id, body.round, attester, t.value);
      if (submitted.ok) pushFriendRoundFinished(user.id); // friends' live rounds
      return reply(submitted, () => ({}));
    }
    case "addRound": {
      const round = roundFrom({ setup: body.setup, date: body.date });
      if (!round) return badRequest();
      return reply(await addCodeTournamentRound(user.id, id, round), (number) => ({ number }));
    }
    case "attestationSetting":
      if (!whole(body.round, 1, 10) || typeof body.required !== "boolean") return badRequest();
      return reply(await setCodeTournamentAttestationSetting(user.id, id, body.round, body.required), () => ({}));
    case "teeSheet": {
      const sheet = teeSheetFrom(body.teeSheet);
      if (!whole(body.round, 1, 10) || !sheet) return badRequest();
      return reply(await setCodeTournamentTeeSheet(user.id, id, body.round, sheet), () => ({}));
    }
    case "cut": {
      const cut = cutFrom(body.cut);
      if (cut === undefined) return badRequest();
      return reply(await setCodeTournamentCut(user.id, id, cut), () => ({}));
    }
    case "visibility": {
      const parsed = liveSettingsFromBody(body);
      if (!parsed.ok) return badRequest();
      const saved = await setCodeTournamentLive(user.id, id, parsed.settings.visibility, parsed.settings.playersCanShare);
      // Before supabase/balata_live_visibility.sql is run, Public and Private still save through the old switch.
      if (!saved.ok && saved.code === "not_installed" && parsed.settings.visibility !== "link") return reply(await setCodeTournamentPublic(user.id, id, parsed.settings.visibility === "public"), () => ({}));
      return reply(saved, () => ({}));
    }
    case "public":
      if (typeof body.isPublic !== "boolean") return badRequest();
      return reply(await setCodeTournamentPublic(user.id, id, body.isPublic), () => ({}));
    case "end":
      { const ended = await endCodeTournament(user.id, id);
        if (ended.ok) pushTourneyResults(user.id, id); // "Final: you finished 3rd" (owner 2026-12-06)
        return reply(ended, () => ({})); }
    default:
      return badRequest();
  }
}

/** DELETE: the organizer deletes the tournament for everyone (Tournament Settings → Delete Tournament). */
async function saveDELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  return reply(await deleteCodeTournament(user.id, id), () => ({}));
}

// Phones looking at it look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsAfter(({ id }: { id: string }) => notifyTourney(id), savePOST);
export const DELETE = signalsAfter(({ id }: { id: string }) => notifyTourney(id), saveDELETE);
