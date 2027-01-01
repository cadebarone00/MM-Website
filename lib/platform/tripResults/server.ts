import "server-only";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import type { BoardNetInputs } from "../boardTripMatches.ts";
import { boardTripNetInputs } from "../boardTripNetServer.ts";
import { roundsToLoad } from "../tripPlayedRounds.ts";
import { getTripRoundScoring } from "../tripScoringServer.ts";

/**
 * What the results engine needs besides today's live round, read on the server: every round already played and each
 * round's course numbers and handicaps (owner 2026-12-30, results truth Part C). It is exactly what the trip page sends
 * the phone (tripPageData.ts), so a server-made picture (the Live Activity, the Dynamic Island) runs the same engine on
 * the same inputs as the Golf tab. Pass the result as tripGolfView's `results`.
 *
 * `notLoaded` = played rounds whose scores couldn't be read: the answer is then not whole (never cached, see below).
 */
export type EngineInputs = { played: TripRoundScoring[]; netInputs: Record<number, BoardNetInputs>; snapshot: TripSetupSnapshot; notLoaded: number[] };

/**
 * Kept per trip on this server, so the players on a trip share one read (a score save updates every player's Live
 * Activity, and each phone asks again every 30 seconds):
 * - rounds dated BEFORE today, with their handicap inputs: 5 minutes. They only change when the organizer corrects an
 *   old card, which then shows within 5 minutes.
 * - today's other rounds (a two-round day): 20 seconds.
 * Old numbers for a moment at worst, never a different rule. A read that wasn't whole is not kept.
 */
const KEEP_TODAY_MS = 20_000, KEEP_PAST_MS = 5 * 60_000;
type Part = { played: TripRoundScoring[]; net: [number, BoardNetInputs][]; notLoaded: number[] };
const kept = new Map<string, { at: number; keep: number; part: Part }>();

async function part(key: string, keep: number, now: number, trip: SavedGolfTrip, viewerId: string, today: string, numbers: number[], extra: TripRoundScoring[]): Promise<Part> {
  const hit = kept.get(key);
  if (hit && now - hit.at < hit.keep) return hit.part;
  const loaded = await Promise.all(numbers.map((n) => getTripRoundScoring(viewerId, trip.trip.id, n).catch(() => "failed" as const)));
  const notLoaded = numbers.filter((_, i) => loaded[i] === "failed");
  const played = loaded.filter((r): r is TripRoundScoring => r !== null && r !== "failed" && r.groups.length > 0);
  let netFailed = false;
  const net = played.length || extra.length
    ? [...await boardTripNetInputs(trip, today, [...played, ...extra]).catch(() => { netFailed = true; return new Map<number, BoardNetInputs>(); })] : [];
  const made = { played, net, notLoaded };
  if (!notLoaded.length && !netFailed) {
    kept.set(key, { at: now, keep, part: made });
    for (const [k, v] of kept) if (now - v.at >= v.keep) kept.delete(k);
  }
  return made;
}

/**
 * `viewerId`: a member of the trip (the scores are the same whoever asks). `today`: the trip's own date. `live`: today's
 * rounds already loaded by the caller (left out of `played`, counted for the handicap inputs).
 */
export async function loadEngineInputs(trip: SavedGolfTrip, snapshot: TripSetupSnapshot, viewerId: string, today: string, live: TripRoundScoring[], now = Date.now()): Promise<EngineInputs> {
  const tripId = trip.trip.id, liveNumbers = live.map((r) => r.roundNumber).sort((a, b) => a - b);
  // Every round dated up to today except the ones the caller already has (a two-round day passes both).
  const numbers = roundsToLoad(trip.rounds, today, null).filter((n) => !liveNumbers.includes(n));
  const dateOf = new Map(trip.rounds.map((r) => [r.roundNumber, r.playDate]));
  const before = numbers.filter((n) => (dateOf.get(n) ?? today) < today), sameDay = numbers.filter((n) => !before.includes(n));
  const [past, rest] = await Promise.all([
    part(`${tripId}|${today}|past`, KEEP_PAST_MS, now, trip, viewerId, today, before, []),
    // Today's rounds: the others on a two-round day, plus the handicap inputs for the live ones the caller passed.
    part(`${tripId}|${today}|today|${liveNumbers.join(",")}`, KEEP_TODAY_MS, now, trip, viewerId, today, sameDay, live),
  ]);
  return { played: [...past.played, ...rest.played], netInputs: Object.fromEntries([...past.net, ...rest.net]) as Record<number, BoardNetInputs>,
    notLoaded: [...past.notLoaded, ...rest.notLoaded], snapshot };
}

/**
 * Every round already played, read FRESH and without the handicap inputs: for a caller that decides something from the
 * cards themselves (the Predict settler) and so must see them as they are now, not a copy a few seconds old.
 * `skip` = round numbers the caller already has (today's live round).
 */
export async function loadPlayedRounds(trip: SavedGolfTrip, viewerId: string, today: string, skip: number[]): Promise<{ played: TripRoundScoring[]; notLoaded: number[] }> {
  const numbers = roundsToLoad(trip.rounds, today, null).filter((n) => !skip.includes(n));
  const loaded = await Promise.all(numbers.map((n) => getTripRoundScoring(viewerId, trip.trip.id, n).catch(() => "failed" as const)));
  return { played: loaded.filter((r): r is TripRoundScoring => r !== null && r !== "failed" && r.groups.length > 0), notLoaded: numbers.filter((_, i) => loaded[i] === "failed") };
}
