import { shotMap, type ShotRow } from "./shotMapApi.ts";
import type { TvHole } from "./tvStats.ts";

/** What the TV's stats and replays are made from. `stage`: "before" = the round hasn't teed off, so its holes are flown over. */
export interface TvRound { course: string; stage: "before" | "on"; holes: TvHole[] }

/** The round the TV is on: today's round still to tee off, else the latest one started, else (nothing played yet) the first. */
export function tvRound<R extends { number: number; started: boolean; date: string | null }>(rounds: R[], today: string): { round: R; before: boolean } | null {
  const order = [...rounds].sort((a, b) => a.number - b.number), latest = [...order].reverse().find((r) => r.started);
  const next = order.find((r) => !r.started && r.number > (latest?.number ?? 0) && (latest ? r.date === today : true));
  // Two rounds in a day: the one just played stays up until the next begins.
  if (next && latest?.date !== today) return { round: next, before: true };
  return latest ? { round: latest, before: false } : null;
}

/** Finished holes by people on the trip, past the TV's wait and with their score as plotted. No ids or times. */
export function tvHoles(rows: { who: { player: string; name: string } | null; row: ShotRow }[], pars: number[], before: number): TvHole[] {
  return rows.flatMap(({ who, row }): TvHole[] => {
    const hole = who && shotMap("", [row], before).holes[0], par = pars[row.hole - 1];
    return who && hole && !hole.edited && hole.ending === "holed" && par ? [{ player: who.player, name: who.name, hole: hole.hole, par, tee: hole.tee, pin: hole.pin, shots: hole.shots }] : [];
  });
}
