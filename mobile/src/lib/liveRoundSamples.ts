import type { LiveRoundInput, LiveRoundKind } from "@/lib/platform/liveRounds";

/**
 * Made-up live rounds for the dev simulators (Building blocks → Friends' live rounds, and the full-screen Live round
 * simulator): each kind (Play / Trip / Tourney / League) at each stage. Nothing here talks to the server.
 */
const PAR = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];
const YARDS = PAR.map((p, i) => (p === 3 ? 165 : p === 4 ? 395 : 540) + (i % 4) * 12);
const ALL = Array.from({ length: 18 }, (_, i) => i + 1);
const SCORES = [5, 4, 3, 4, 4, 5, 2, 5, 4, 3, 5]; // 11 holes: +1 with a birdie and an eagle

export type Mode = "teeing" | "mid" | "final" | "noYards" | "hidden";
export const MODES: [Mode, string][] = [["teeing", "Teeing off"], ["mid", "Thru 11"], ["final", "Final"], ["noYards", "No yardages"], ["hidden", "Event hidden"]];
export const KINDS: [LiveRoundKind, string][] = [["play", "Play"], ["trip", "Trip"], ["tourney", "Tourney"], ["league", "League"]];

export function sample(kind: LiveRoundKind, mode: Mode, name = "Cade Barone", id = "p1", username = "cadebarone"): LiveRoundInput {
  const played = mode === "teeing" ? 0 : mode === "final" ? 18 : SCORES.length;
  const strokes = (i: number) => SCORES[i] ?? PAR[i] + (i % 5 === 0 ? 1 : 0);
  const event = kind === "play" ? null : kind === "trip" ? { name: "Myrtle Beach Trip", extra: { kind: "trip" as const, match: "Cade & Cam vs Jack & Will", team: "Maroon" } }
    : kind === "tourney" ? { name: "Club Championship", extra: { kind: "tourney" as const, place: "T3" } } : { name: "Tuesday Night League", extra: { kind: "league" as const, place: "2nd" } };
  return {
    kind, sourceId: `${kind}-sample`, player: { profileId: id, name, username, photoUrl: null }, course: "Pebble Beach Golf Links", tee: kind === "play" ? "Blue" : null,
    order: ALL, par: PAR, yards: mode === "noYards" || kind !== "play" ? null : YARDS,
    scores: Array.from({ length: played }, (_, i) => ({ hole: i + 1, strokes: strokes(i), putts: 2, fairway: i % 3 ? "center" as const : "left" as const, green: i % 2 ? "center" as const : "down" as const })),
    tracked: { putts: kind === "play", fairways: kind === "play", greens: kind === "play" },
    startedAt: "2026-12-06T15:00:00Z", finishedAt: mode === "final" ? "2026-12-06T19:10:00Z" : null, event,
  };
}
