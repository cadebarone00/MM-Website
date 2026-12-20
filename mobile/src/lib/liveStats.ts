import type { TrackedStats } from "@/lib/platform/personalRound";
import type { ShotResult } from "@/lib/platform/playerRounds";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import type { MyStats } from "./useRoundScoring.ts";

export type HoleStats = { putts: number | null; fairway: ShotResult | null; green: ShotResult | null };
export const statsKeyOf = (s: HoleStats) => `${s.putts ?? ""}|${s.fairway ?? ""}|${s.green ?? ""}`;
const BLANK = statsKeyOf({ putts: null, fairway: null, green: null });

/**
 * My holes whose putts / fairway / green the round doesn't have yet (hole = 1–18). `settled`: what this phone last sent
 * (or had refused) per hole. A hole that's blank here and was never sent is left alone, so a phone without my stats
 * (new phone, still loading) never clears what the round already has.
 */
export function statsToSend(mine: MyStats, on: TrackedStats, round: Pick<SharedRound, "holes">, me: string, settled: ReadonlyMap<number, string>): (HoleStats & { hole: number })[] {
  return Array.from({ length: 18 }, (_, h) => ({ hole: h + 1, putts: on.putts ? mine.putts[h] ?? null : null,
    fairway: on.fairways ? mine.fairways[h] ?? null : null, green: on.greens ? mine.greens[h] ?? null : null })).filter((row) => {
    const key = statsKeyOf(row), last = settled.get(row.hole);
    if (last !== undefined) return last !== key;
    if (key === BLANK) return false;
    const had = round.holes.find((x) => x.profileId === me && x.hole === row.hole);
    return key !== statsKeyOf({ putts: had?.putts ?? null, fairway: had?.fairway ?? null, green: had?.green ?? null });
  });
}
