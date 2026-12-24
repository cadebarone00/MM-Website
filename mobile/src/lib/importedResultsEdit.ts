import { roundPointValues, type ImportedTrip, type MatchChange, type PastFormat, type ResultChanges, type RoundChange } from "@/lib/platform/pastTripModel";
import type { MatchWinner } from "@/lib/platform/pastMatchPlay";

/** One round on the Edit Results screen (owner 2026-12-24). `split` = Front / Back / Overall points. */
export type RoundEdit = { format: PastFormat; perMatch: number; nassau: boolean; split: [number, number, number] };
/** One match: its winner, and its Front / Back / Overall winners for a Nassau round (null = not picked yet). */
export type MatchEdit = { winner: MatchWinner; parts: (MatchWinner | null)[] };

/** The default split for a points value (roundPointValues' rule, halves only). */
export const defaultSplit = (perMatch: number): [number, number, number] => [...roundPointValues({ points: "nassau", pointsPerMatch: perMatch }).nassau!];
const sameList = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The screen's starting values: what the trip has saved. */
export function editStart(trip: ImportedTrip): { rounds: Record<number, RoundEdit>; matches: MatchEdit[] } {
  const rounds = Object.fromEntries(trip.rounds.map((r) => {
    const values = roundPointValues(r);
    return [r.number, { format: r.format, perMatch: values.perMatch, nassau: values.nassau !== null, split: [...(values.nassau ?? defaultSplit(values.perMatch))] as [number, number, number] }];
  }));
  return { rounds, matches: trip.matches.map((m) => ({ winner: m.winner, parts: m.nassau ? [...m.nassau] : [null, null, null] })) };
}

/** What changed, as the imported-results route expects it. */
export function editChanges(trip: ImportedTrip, rounds: Record<number, RoundEdit>, matches: MatchEdit[]): ResultChanges {
  const roundChanges: RoundChange[] = trip.rounds.flatMap((r) => {
    const now = rounds[r.number];
    if (!now) return [];
    const before = roundPointValues(r), c: RoundChange = { round: r.number };
    if (now.format !== r.format) c.format = now.format;
    if (now.perMatch !== before.perMatch) c.pointsPerMatch = now.perMatch;
    if (now.nassau !== (before.nassau !== null)) c.nassau = now.nassau;
    // What the screen shows is what's saved (review 2026-12-24): any Nassau change sends the split shown.
    if (now.nassau && (c.pointsPerMatch !== undefined || c.nassau || !sameList(now.split, before.nassau ?? defaultSplit(before.perMatch)))) c.nassauPoints = now.split;
    return Object.keys(c).length > 1 ? [c] : [];
  });
  const matchChanges: MatchChange[] = trip.matches.flatMap((m, index) => {
    const now = matches[index], round = rounds[m.round];
    if (!now || !round || m.result === "Forfeit") return [];
    if (round.nassau) {
      if (!now.parts.every((p) => p !== null)) return [];
      const parts = now.parts as [MatchWinner, MatchWinner, MatchWinner];
      return m.nassau && sameList(m.nassau, parts) ? [] : [{ index, winner: parts[2], nassau: parts }];
    }
    return now.winner !== m.winner ? [{ index, winner: now.winner }] : [];
  });
  return { scores: [], matches: matchChanges, rounds: roundChanges };
}

/** The first Nassau round with a match still missing its Front / Back / Overall, or null (hole-by-hole trips work them out). */
export function missingNassau(trip: ImportedTrip, rounds: Record<number, RoundEdit>, matches: MatchEdit[]): number | null {
  if (trip.remember === "holes") return null;
  const r = trip.rounds.find((x) => rounds[x.number]?.nassau && trip.matches.some((m, i) => m.round === x.number && m.result !== "Forfeit" && matches[i]?.parts.some((p) => p === null)));
  return r?.number ?? null;
}
