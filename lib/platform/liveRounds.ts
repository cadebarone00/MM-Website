import type { ShotResult } from "./playerRounds.ts";
import type { DaySchedule, LiveRoundDay } from "./liveRoundDay.ts";

/**
 * Friends' live rounds (docs/superpowers/specs/2026-12-06-friends-live-rounds-design.md): one shape for a player's
 * round being played right now, whatever kind it is (Play, Trip, Tourney, League). Each source is turned into a
 * LiveRoundInput (liveRoundSources.ts) and built here. Pure: the server, the website and the app all use it.
 */
export type LiveRoundKind = "play" | "trip" | "tourney" | "league";
/** A finished round stays up ("Final") this long after the player submits (same as the Live Activity's OVER_MINUTES). */
export const FINAL_MINUTES = 60;
/** A round left open (never submitted or ended) stops counting as live this long after it started. */
export const STALE_HOURS = 16;

export interface LiveRoundPlayer { profileId: string; name: string; username: string | null; photoUrl: string | null }
export interface LiveRoundHole { hole: number; par: number; yards: number | null; strokes: number | null; putts: number | null; fairway: ShotResult | null; green: ShotResult | null }
export type LiveRoundExtra =
  | { kind: "trip"; match: string | null; team: string | null }
  | { kind: "tourney"; place: string | null }
  | { kind: "league"; place: string | null };
/** `extra` is null when the viewer isn't allowed inside the event (liveRoundWatch.ts stripEventExtra). */
export interface LiveRoundEvent { name: string; extra: LiveRoundExtra | null }

export interface LiveRoundInput {
  kind: LiveRoundKind; sourceId: string; player: LiveRoundPlayer;
  course: string; tee: string | null;
  teeRating?: number | null; teeSlope?: number | null;
  /** Hole numbers in the order they're played (9 holes, or 10→18 then 1→9). */
  order: number[];
  /** Index 0 = hole 1. */
  par: number[]; yards: (number | null)[] | null;
  scores: { hole: number; strokes: number | null; putts?: number | null; fairway?: ShotResult | null; green?: ShotResult | null }[];
  tracked: { putts: boolean; fairways: boolean; greens: boolean };
  startedAt: string; finishedAt: string | null; event: LiveRoundEvent | null;
  /** false = the pars are a guess (a trip round with no confirmed pars): no eagle pushes. Missing = known. */
  parsKnown?: boolean;
  /** Trip / Tourney / League: the event's rounds on this round's date (liveRoundDay.ts). */
  schedule?: DaySchedule | null;
}

export interface LiveRound {
  kind: LiveRoundKind; sourceId: string; player: LiveRoundPlayer; course: string; tee: string | null;
  teeRating?: number | null; teeSlope?: number | null;
  totalYards: number | null;
  /** In play order. */
  holes: LiveRoundHole[];
  toPar: number; thru: number;
  /** Projected total strokes at this pace; null before the first hole. */
  pace: number | null;
  /** The first unscored hole in play order; null once every hole is scored. */
  currentHole: { hole: number; yards: number | null } | null;
  /** Tracking configuration; absent on older server responses. */
  tracked?: LiveRoundInput["tracked"];
  /** null = not tracked or no recorded values. Fairways / greens as "hit/possible". */
  stats: { fairways: string | null; greens: string | null; putts: number | null };
  status: "live" | "final"; startedAt: string; finishedAt: string | null; event: LiveRoundEvent | null;
  parsKnown: boolean;
  /** Optional upcoming tee time when supplied by a source. */
  teeTime?: string | null;
  /** The player's day (live / between rounds / final), sent when the app asks for the whole day (liveRoundDay.ts). */
  day?: LiveRoundDay;
}

export interface LiveRoundCard {
  kind: LiveRoundKind; player: LiveRoundPlayer; course: string; tee: string | null; toPar: number; thru: number;
  currentHole: LiveRound["currentHole"]; status: LiveRound["status"]; eventName: string | null;
  finishedAt?: string | null; day?: LiveRoundDay;
  /** Par for the current hole, absent on older servers or when pars are estimated. */
  currentHolePar?: number | null;
  /** Upcoming tee time, when supplied by a source. */
  teeTime?: string | null;
  /** Total strokes so far, shown as "75 (+3)" on finished cards; absent on older servers. */
  strokes?: number;
}

export function buildLiveRound(input: LiveRoundInput): LiveRound {
  const byHole = new Map(input.scores.map((s) => [s.hole, s]));
  const holes: LiveRoundHole[] = input.order.map((hole) => {
    const s = byHole.get(hole);
    return {
      hole, par: input.par[hole - 1] ?? 4, yards: input.yards?.[hole - 1] ?? null, strokes: s?.strokes ?? null,
      putts: s?.putts ?? null, fairway: s?.fairway ?? null, green: s?.green ?? null,
    };
  });
  const scored = holes.filter((h) => h.strokes !== null);
  const strokes = scored.reduce((sum, h) => sum + (h.strokes ?? 0), 0);
  const parSoFar = scored.reduce((sum, h) => sum + h.par, 0);
  const totalPar = holes.reduce((sum, h) => sum + h.par, 0);
  const next = holes.find((h) => h.strokes === null);
  const known = holes.map((h) => h.yards);
  const totalYards = input.yards && known.some((y) => y !== null) ? known.reduce<number>((sum, y) => sum + (y ?? 0), 0) : null;

  const fairwayHoles = scored.filter((h) => h.par >= 4 && h.fairway !== null);
  const greenHoles = scored.filter((h) => h.green !== null);
  const puttHoles = scored.filter((h) => h.putts !== null);
  const stats = {
    fairways: input.tracked.fairways && fairwayHoles.length ? `${fairwayHoles.filter((h) => h.fairway === "center").length}/${fairwayHoles.length}` : null,
    greens: input.tracked.greens && greenHoles.length ? `${greenHoles.filter((h) => h.green === "center").length}/${greenHoles.length}` : null,
    putts: input.tracked.putts && puttHoles.length ? puttHoles.reduce((sum, h) => sum + (h.putts ?? 0), 0) : null,
  };

  return {
    kind: input.kind, sourceId: input.sourceId, player: input.player, course: input.course, tee: input.tee, teeRating: input.teeRating, teeSlope: input.teeSlope, totalYards, holes,
    toPar: strokes - parSoFar, thru: scored.length, pace: scored.length && parSoFar ? Math.round((strokes / parSoFar) * totalPar) : null,
    currentHole: next ? { hole: next.hole, yards: next.yards } : null, stats, tracked: input.tracked,
    status: input.finishedAt ? "final" : "live", startedAt: input.startedAt, finishedAt: input.finishedAt, event: input.event,
    parsKnown: input.parsKnown !== false,
  };
}

/** Has any tracked stat been entered yet? Until then a live sheet says Stats Off (owner 2026-12-20). */
export const hasLiveStats = (tracked: LiveRoundInput["tracked"], holes: Pick<LiveRoundHole, "putts" | "fairway" | "green">[]) =>
  holes.some((h) => (tracked.putts && h.putts !== null) || (tracked.fairways && h.fairway !== null) || (tracked.greens && h.green !== null));

/** Still shown: playing, or finished less than FINAL_MINUTES ago. */
export function isLive(input: Pick<LiveRoundInput, "finishedAt">, now: Date): boolean {
  if (!input.finishedAt) return true;
  return now.getTime() - new Date(input.finishedAt).getTime() < FINAL_MINUTES * 60_000;
}

export function liveCard(round: LiveRound): LiveRoundCard {
  return {
    kind: round.kind, player: round.player, course: round.course, tee: round.tee, toPar: round.toPar, thru: round.thru,
    strokes: round.holes.reduce((sum, h) => sum + (h.strokes ?? 0), 0),
    currentHole: round.currentHole, currentHolePar: round.parsKnown && round.currentHole ? round.holes.find((h) => h.hole === round.currentHole?.hole)?.par ?? null : null, status: round.status, eventName: round.event?.name ?? null,
    ...(round.day ? { finishedAt: round.finishedAt, day: round.day } : {}),
  };
}

/** Playing tab order: live before final, furthest along first, then by name. */
export function sortCards(cards: LiveRoundCard[]): LiveRoundCard[] {
  return [...cards].sort((a, b) =>
    (a.status === b.status ? 0 : a.status === "live" ? -1 : 1) || b.thru - a.thru || a.player.name.localeCompare(b.player.name));
}

export function toParLabel(toPar: number): string {
  return toPar === 0 ? "E" : toPar > 0 ? `+${toPar}` : String(toPar);
}
