import type { TripResults } from "./index.ts";

/** How many players each team sits out in one round. */
export function sitOutCounts(sitOuts: TripResults["sitOuts"] | undefined, round: number): [number, number] {
  const counts: [number, number] = [0, 0];
  for (const entry of sitOuts ?? []) if (entry.round === round) counts[entry.team] += entry.ids.length;
  return counts;
}

/** "1 Maroon player sits out" / "2 Maroon and 1 White sit out"; "" when nobody sits out. */
export function sitOutLine(counts: [number, number], teamNames: [string, string]): string {
  const parts = ([0, 1] as const).filter(i => counts[i] > 0).map(i => ({ n: counts[i], name: teamNames[i] }));
  if (parts.length === 0) return "";
  if (parts.length === 1) return `${parts[0].n} ${parts[0].name} ${parts[0].n === 1 ? "player sits" : "players sit"} out`;
  return `${parts[0].n} ${parts[0].name} and ${parts[1].n} ${parts[1].name} sit out`;
}
