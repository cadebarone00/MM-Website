import type { Market, TripSetup } from "./predictBets";
import { roundProjection } from "./predictWinOdds";
import { tripSetupFromSaved, type SavedTripPredictInput } from "./predictFromSaved";
import { predictSettingsFrom } from "./tripHome";
import { tripSchedule } from "./tripScheduleView";
import { buildTripCardModels, cardOdds, type Chances } from "./tripCardOdds";

/**
 * My Trips cards → the odds saved per trip (supabase/golf_trip_card_odds.sql, project_specs.md "My Trips cards").
 * Built from the real saved trip through the Predict bridge (predictFromSaved.ts: saved teams, Match Selection
 * pairings, every round's real scores, players' profile rounds), worked out with the exact math in tripCardOdds.ts. One saved card per trip, shared by everyone
 * on it; each viewer's own side ("my team", "my next match") is read off it when the list asks.
 * Golf Trips with Predict switched on and a team competition only; anything else = no card odds.
 */

export interface SavedCardMatch {
  round: number; course: string | null; /** The round's format ("Singles", "Fourball"…); null = not set. */ format: string | null;
  left: string[]; right: string[]; /** Left side's [win, halve, lose]. */ chances: Chances; done: boolean;
  /** Points the left side gets (exact once done) out of `worth`. */ leftPoints: number; worth: number;
}
export interface SavedTripCard {
  v: 1;
  teamNames: [string, string];
  /** [team 0 wins, tie, team 1 wins]. */
  team: Chances;
  /** Golfer name → team (0 / 1). Names are how Predict's setup knows players. */
  teams: Record<string, 0 | 1>;
  /** Accepted member profile id → their golfer name, so each viewer finds themselves. */
  names: Record<string, string>;
  /** Every set match, in round order. */
  matches: SavedCardMatch[];
}

/** Saved for a trip whose organizer switched Predict off: the card shows no % lines at all. */
export const PREDICT_OFF = { v: 1, off: true } as const;

/**
 * What the trips list sends per trip: my side of the odds, or { off } (Predict switched off: no lines at all).
 * A trip missing from the list's `cardOdds` = no odds yet: the card shows the line greyed out at 50%.
 */
export type TripCardOdds = TripCardOddsView | { off: true };

/** What one viewer's card shows. `team` / `next` are from MY side: [mine, tie / halve, theirs]. */
export interface TripCardOddsView {
  teamNames: [string, string];
  myTeam: 0 | 1 | null;
  /** Mine first when I'm on a team; otherwise [team 0, tie, team 1]. */
  team: Chances;
  next: { round: number; course: string | null; format: string | null; mine: string[]; theirs: string[]; chances: Chances } | null;
  /** Points banked from finished matches: [mine, theirs] (team 0 first when I'm not on a team). */
  points: [number, number];
  /** Finished matches each team won / lost / halved, from MY team's side. */
  record: { won: number; lost: number; halved: number };
  /** The format to show on the card: my next match's, else the first match's. */
  format: string | null;
  /** PROJECTED (owner 2026-12-21): each team's points when the competition is over, Predict's average, mine first. */
  projected?: [number, number] | null;
}

/** The trip's Predict setup + saved card, or null when the card shows no odds (Predict off, no teams / matches yet). */
export function tripCardFromSaved(input: SavedTripPredictInput): { setup: TripSetup; card: SavedTripCard } | null {
  const values = input.setupSnapshot.values as Record<string, unknown>;
  if (!predictSettingsFrom(values).on) return null;
  const setup = tripSetupFromSaved(input);
  if (!setup) return null;
  const odds = cardOdds(setup, buildTripCardModels(setup));
  if (!odds.team) return null;
  const name = new Map(setup.players.map((p) => [p.id, p.name]));
  const course = (r: number) => input.savedTrip.rounds.find((x) => x.roundNumber === r + 1)?.courseName ?? null;
  const slots = tripSchedule(values, input.setupSnapshot.basis).slots;
  const formats = (values.compFormats ?? {}) as Record<string, { format?: string }>;
  const format = (r: number) => formats[slots[r]?.key ?? ""]?.format ?? null;
  const matches = setup.rounds.flatMap((round, r) => round.matches.map((m, i) => ({
    round: r + 1, course: course(r), format: format(r), left: m.left.map((id) => name.get(id) ?? id), right: m.right.map((id) => name.get(id) ?? id),
    chances: odds.matches[r][i].chances.map(clamp01) as Chances, done: odds.matches[r][i].done, leftPoints: odds.matches[r][i].leftPoints, worth: odds.matches[r][i].worth,
  })));
  const teams: Record<string, 0 | 1> = {};
  const names: Record<string, string> = {};
  for (const p of setup.players) { names[p.id] = p.name; if (p.team !== null) teams[p.name] = p.team; }
  return { setup, card: { v: 1, teamNames: setup.teamNames, team: odds.team, teams, names, matches } };
}

/** Predict's own odds for each set match, small enough to keep next to Team Winner's (owner 2026-12-29). */
export interface PredictMatchChance { round: number; left: string; right: string; chances: Chances }
export const predictMatchChances = (markets: Market[]): PredictMatchChance[] => markets.flatMap((m) => m.kind === "matches"
  ? m.matches.map((x) => ({ round: m.round + 1, left: x.left, right: x.right, chances: x.chances as Chances })) : []);
/**
 * The card with Predict's numbers in it (owner 2026-12-29: "card vs predict should literally be the same number"): the team
 * bar and every match still being played. The card's own math only fills in a match Predict has no odds for yet.
 */
export function withPredictOdds(card: SavedTripCard, saved: { chances: Chances; matches?: PredictMatchChance[] } | null): SavedTripCard {
  if (!saved) return card;
  const matches = card.matches.map((m) => {
    if (m.done) return m;
    const left = m.left.join(" & "), right = m.right.join(" & ");
    const same = saved.matches?.find((x) => x.round === m.round && x.left === left && x.right === right);
    return same ? { ...m, chances: same.chances } : m;
  });
  return { ...card, team: saved.chances, matches };
}

/** One viewer's side of a saved card. */
/** `expected` = Predict's average final points [team 0, team 1] (null / undefined = none). */
export function cardForViewer(card: SavedTripCard, profileId: string, expected?: [number, number] | null): TripCardOddsView {
  const me = card.names[profileId] ?? null;
  const myTeam = me !== null && me in card.teams ? card.teams[me] : null;
  const flip = myTeam === 1;
  const [a, tie, b] = card.team;
  const team: Chances = flip ? [b, tie, a] : [a, tie, b];
  // Which side of a match is "mine": my own match by name, else my team's side.
  const leftIsMine = (m: SavedCardMatch) => (me !== null && m.left.includes(me)) || (!(me !== null && m.right.includes(me)) && (card.teams[m.left[0]] ?? 0) === (myTeam ?? 0));
  const points: [number, number] = [0, 0];
  const record = { won: 0, lost: 0, halved: 0 };
  for (const m of card.matches.filter((x) => x.done)) {
    const mine = leftIsMine(m);
    points[0] += mine ? m.leftPoints : m.worth - m.leftPoints;
    points[1] += mine ? m.worth - m.leftPoints : m.leftPoints;
    const [w, , l] = m.chances;
    if (w > 0.5) record[mine ? "won" : "lost"]++; else if (l > 0.5) record[mine ? "lost" : "won"]++; else record.halved++;
  }
  const mineNext = me === null ? undefined : card.matches.find((m) => !m.done && (m.left.includes(me) || m.right.includes(me)));
  const next = !mineNext ? null : (() => {
    const left = mineNext.left.includes(me!);
    const [w, h, l] = mineNext.chances;
    return { round: mineNext.round, course: mineNext.course, format: mineNext.format ?? null, mine: left ? mineNext.left : mineNext.right, theirs: left ? mineNext.right : mineNext.left, chances: (left ? [w, h, l] : [l, h, w]) as Chances };
  })();
  const projected = expected ? roundProjection(flip ? [expected[1], expected[0]] : expected) : null;
  return { teamNames: flip ? [card.teamNames[1], card.teamNames[0]] : card.teamNames, myTeam, team, next, points, record, format: next?.format ?? card.matches[0]?.format ?? null, ...(projected ? { projected } : {}) };
}

/** A saved card read back from the database: well-formed, "off" (Predict switched off) or null. */
/** A chance kept inside 0–1: a decided match's sum can land a hair over 1 (1.0000000000000002, owner 2026-12-21). */
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export function parseSavedCard(value: unknown): SavedTripCard | "off" | null {
  if (!value || typeof value !== "object") return null;
  if ((value as { off?: unknown }).off === true) return "off";
  const c = value as Partial<SavedTripCard>;
  // A rounding hair outside 0–1 is still a chance (it threw the whole card away: "Teams not picked yet", owner 2026-12-21).
  const chances = (x: unknown) => Array.isArray(x) && x.length === 3 && x.every((n) => typeof n === "number" && n >= -1e-9 && n <= 1 + 1e-9);
  if (c.v !== 1 || !Array.isArray(c.teamNames) || c.teamNames.length !== 2 || !chances(c.team) || !c.teams || !c.names || !Array.isArray(c.matches)) return null;
  if (!c.matches.every((m) => m && Array.isArray(m.left) && Array.isArray(m.right) && chances(m.chances) && Number.isInteger(m.round) && typeof m.leftPoints === "number" && typeof m.worth === "number")) return null;
  return { ...c, team: c.team!.map(clamp01) as Chances, matches: c.matches.map((m) => ({ ...m, chances: m.chances.map(clamp01) as Chances })) } as SavedTripCard;
}
