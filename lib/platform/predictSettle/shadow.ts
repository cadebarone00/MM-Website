import type { SettleFacts } from "./facts.ts";
import { parsePoolKey } from "./keys.ts";
import { settlePool } from "./settle.ts";

/** One pool the settler and today's grading see differently. "open" = that side hasn't decided it. */
export interface ShadowDiff { key: string; today: number[] | "open"; settler: number[] | "refund" | "open" }

const EPS = 1e-9;

/**
 * The settler in shadow (owner 2026-12-30, the safe way to switch): it grades the pools it covers beside today's code
 * and lists every difference. It pays nothing and changes nothing. On an ordinary round the list is empty
 * (crossCheck.test.ts); what shows up is a round today's grading can't settle (a sit-out, a withdrawal, an early end) or
 * settles before the cards are in. Never throws: a problem here must not touch the odds refresh.
 */
export function shadowDiffs(pools: { key: string; outcomes: string[]; ids?: string[]; chances: number[]; done?: boolean }[], facts: SettleFacts): ShadowDiff[] {
  try {
    const diffs: ShadowDiff[] = [];
    for (const pool of pools) {
      if (!parsePoolKey(pool.key)) continue;
      const settled = settlePool(pool, facts);
      const today: ShadowDiff["today"] = pool.done ? pool.chances : "open";
      const settler: ShadowDiff["settler"] = settled === null ? "open" : "refund" in settled ? "refund" : settled.chances;
      const same = today === "open" || settler === "open" || settler === "refund"
        ? today === settler
        : today.length === settler.length && today.every((c, i) => Math.abs(c - settler[i]) < EPS);
      if (!same) diffs.push({ key: pool.key, today, settler });
    }
    return diffs;
  } catch {
    return [];
  }
}
