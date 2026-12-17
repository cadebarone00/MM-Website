import { holeRange, holeYardsFor, playOrder, roundStats } from "./personalRound.ts";
import type { SharedRound } from "./sharedRoundTypes.ts";
import { playerStarted, type TripRoundScoring } from "./tripScoring.ts";
import type { CodeTournament } from "./codeTournaments.ts";
import type { League } from "./leagues.ts";
import type { LiveRoundInput, LiveRoundPlayer } from "./liveRounds.ts";

/**
 * Each round source → one LiveRoundInput (docs/superpowers/specs/2026-12-06-friends-live-rounds-design.md 6a/6c).
 * Pure; liveRoundsServer.ts loads the data. null = this player isn't live in this round.
 */
const NO_STATS = { putts: false, fairways: false, greens: false };
const ALL_18 = Array.from({ length: 18 }, (_, i) => i + 1);

/** 18 holes starting on `start` (shotgun) and going around. */
function aroundFrom(start: number | undefined): number[] {
  const s = start && start >= 1 && start <= 18 ? start : 1;
  return [...ALL_18.slice(s - 1), ...ALL_18.slice(0, s - 1)];
}

/** Play round: the player must have joined; an ended round counts only if they submitted. */
export function fromSharedRound(round: SharedRound, player: LiveRoundPlayer): LiveRoundInput | null {
  const me = round.players.find((p) => p.profileId === player.profileId);
  if (!me || me.status !== "joined") return null;
  const submittedAt = me.submittedAt ?? null;
  if (round.status !== "live" && !submittedAt) return null;
  const { setup } = round;
  const stats = roundStats(setup);
  const tee = setup.players?.find((p) => p.profileId === player.profileId)?.tee ?? setup.tee;
  return {
    kind: "play", sourceId: round.id, player, course: setup.course.name, tee: tee?.name ?? null,
    teeRating: tee?.rating ?? null, teeSlope: tee?.slope ?? null,
    order: playOrder(holeRange(setup.holes), setup.startHole).map((i) => i + 1),
    par: setup.course.par, yards: holeYardsFor(setup, player.profileId),
    scores: round.holes.filter((h) => h.profileId === player.profileId)
      .map((h) => ({ hole: h.hole, strokes: h.strokes, putts: h.putts ?? null, fairway: h.fairway ?? null, green: h.green ?? null })),
    tracked: { putts: stats.putts, fairways: stats.fairways, greens: stats.greens },
    startedAt: round.startedAt, finishedAt: submittedAt, event: null,
  };
}

/** Trip round: live once the player's group pressed Start round. The caller supplies course details and match/team. */
export function fromTripScoring(input: {
  tripId: string; tripName: string; scoring: TripRoundScoring; player: LiveRoundPlayer; course: string; tee: string | null;
  teeRating?: number | null; teeSlope?: number | null;
  /** null = the round has no confirmed pars yet (par 4s are shown, no eagle is guessed). */
  par: number[] | null; yards: (number | null)[] | null; match: string | null; team: string | null;
}): LiveRoundInput | null {
  const group = input.scoring.groups.find((g) => g.players.some((p) => p.profileId === input.player.profileId));
  if (!group || !playerStarted(group, input.player.profileId)) return null; // live once I pressed Start (Round Moments Step 2)
  const me = group.players.find((p) => p.profileId === input.player.profileId)!;
  // The player's own entry wins over an attester's for the same hole.
  const byHole = new Map<number, TripRoundScoring["entries"][number]>();
  for (const e of input.scoring.entries) {
    if (e.scoredProfileId !== input.player.profileId) continue;
    const had = byHole.get(e.hole);
    if (!had || e.enteredByProfileId === input.player.profileId) byHole.set(e.hole, e);
  }
  return {
    kind: "trip", sourceId: `${input.tripId}:${input.scoring.roundNumber}`, player: input.player, course: input.course, tee: input.tee,
    teeRating: input.teeRating, teeSlope: input.teeSlope,
    order: aroundFrom(group.startHole), par: input.par ?? ALL_18.map(() => 4), parsKnown: input.par !== null, yards: input.yards,
    scores: [...byHole.values()].map((e) => ({ hole: e.hole, strokes: e.strokes, putts: e.putts, fairway: e.fairway, green: e.green })),
    tracked: { putts: true, fairways: true, greens: true },
    startedAt: (me.startedAt ?? group.startedAt) as string, finishedAt: me.submittedAt, event: { name: input.tripName, extra: { kind: "trip", match: input.match, team: input.team } },
  };
}

/** Tourney (code tournament) round `roundNo`: live once the player has a score in it. */
export function fromCodeTournament(t: CodeTournament, roundNo: number, player: LiveRoundPlayer, place: string | null, submittedAt: string | null): LiveRoundInput | null {
  const round = t.rounds.find((r) => r.number === roundNo);
  const holes = t.holes.filter((h) => h.profileId === player.profileId && h.round === roundNo);
  if (!round || !holes.length) return null;
  return {
    kind: "tourney", sourceId: `${t.id}:${roundNo}`, player, course: round.setup.course.name, tee: round.setup.tee?.name ?? null,
    teeRating: round.setup.tee?.rating ?? null, teeSlope: round.setup.tee?.slope ?? null,
    order: ALL_18, par: round.setup.course.par, yards: null, scores: holes.map((h) => ({ hole: h.hole, strokes: h.strokes })),
    tracked: NO_STATS, startedAt: round.scoringStartedAt ?? `${round.date}T00:00:00Z`, finishedAt: submittedAt,
    event: { name: t.name, extra: { kind: "tourney", place } },
  };
}

/** League round: live once the player has a score. Order starts at the group's shotgun hole. */
export function fromLeague(l: League, player: LiveRoundPlayer, place: string | null, submittedAt: string | null): LiveRoundInput | null {
  const holes = l.holes.filter((h) => h.profileId === player.profileId);
  if (!holes.length) return null;
  const group = l.groups.find((g) => g.players.includes(player.profileId));
  return {
    kind: "league", sourceId: l.id, player, course: l.course.name, tee: l.course.tee?.name ?? null,
    teeRating: l.course.tee?.rating ?? null, teeSlope: l.course.tee?.slope ?? null,
    order: aroundFrom(group?.hole), par: l.course.par, yards: null, scores: holes.map((h) => ({ hole: h.hole, strokes: h.strokes })),
    tracked: NO_STATS, startedAt: `${l.date}T00:00:00Z`, finishedAt: submittedAt,
    event: { name: l.name, extra: { kind: "league", place } },
  };
}
