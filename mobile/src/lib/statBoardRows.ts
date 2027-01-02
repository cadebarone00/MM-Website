import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import type { BoardStat, HoleStat, RoundHighlight, StretchStat } from "@/lib/platform/tripInsights";
import { placeLabels } from "@/lib/platform/tripRecords/groups";
import type { StatDetail } from "~/components/trips/TripStatDetail.tsx";
import { minusSign } from "./playBoxLook.ts";

/**
 * A Stats leaderboard's rows (owner 2027-01-02: tap Hardest hole and see every hole in order; tap Pars and see everyone,
 * most to fewest). Only the look: every number comes ranked from lib/platform/tripInsights.ts. `n` is the number the
 * places are worked out from ("T2" ties, the Records rule).
 */
export type BoardRow = { key: string; title: string; sub?: string; n: number; value: string; live: boolean; open?: StatDetail };

const toPar = (n: number, decimals: number) => { const v = Number(n.toFixed(decimals)); return v === 0 ? "E" : v > 0 ? `+${v.toFixed(decimals)}` : minusSign(v.toFixed(decimals)); };
const shortCourse = (name: string) => courseDisplayName(name).split(/\s+/).slice(0, 2).join(" ");
const played = (plays: number) => `${plays} played`;

/** A stat's number as shown (the Stats tab's own rule for the Rates; counts and scores are whole numbers). */
export function statValue(unit: BoardStat["unit"], n: number): string {
  if (unit === "pct") return `${n}%`;
  if (unit === "toPar") return toPar(n, Number.isInteger(n) ? 0 : Math.abs(n) >= 3 ? 1 : 2);
  if (unit === "num") return n.toFixed(1);
  return String(Math.round(n));
}

/** The shown text back to a number ("+3.3" = 3.3, "E" = 0, "−1" = -1, "42%" = 42). */
const shownNumber = (text: string) => text === "E" ? 0 : Number(text.replace("−", "-").replace(/[+%]/g, ""));

export function playerRows(stat: BoardStat): BoardRow[] {
  // Places go by the number as shown, so two "+3.3"s tie (final review 2027-01-02).
  return stat.ranking.map((r) => { const value = statValue(stat.unit, r.value); return { key: r.profileId, title: r.name, n: shownNumber(value), value, live: r.live }; });
}

const holeOpen = (title: string, h: HoleStat): StatDetail => ({ kind: "holes", title, course: h.course, from: h.hole, to: h.hole });

/** Every hole played on the trip: hardest or easiest first by average to par, or by birdie / bogey rate. */
export function holeRows(holes: HoleStat[], order: "hard" | "easy" | "birdies" | "bogeys"): BoardRow[] {
  const title = (h: HoleStat) => `${shortCourse(h.course)} #${h.hole}`;
  if (order === "hard" || order === "easy") {
    const list = order === "hard" ? holes : [...holes].sort((a, b) => a.avgToPar - b.avgToPar || a.course.localeCompare(b.course) || a.hole - b.hole);
    return list.map((h) => ({ key: `${h.course}#${h.hole}`, title: title(h), sub: `Par ${h.par}  ${played(h.plays)}`, n: h.avgToPar, value: toPar(h.avgToPar, 2), live: false,
      open: holeOpen(order === "hard" ? "Hardest hole" : "Easiest hole", h) }));
  }
  const count = (h: HoleStat) => order === "birdies" ? h.birdies : h.bogeys;
  return [...holes].sort((a, b) => count(b) / b.plays - count(a) / a.plays || count(b) - count(a) || a.course.localeCompare(b.course) || a.hole - b.hole)
    .map((h) => ({ key: `${h.course}#${h.hole}`, title: title(h), sub: `Par ${h.par}`, n: count(h) / h.plays, value: `${count(h)} of ${h.plays}`, live: false,
      open: holeOpen(order === "birdies" ? "Most birdies" : "Most bogeys", h) }));
}

export function stretchRows(stretches: StretchStat[], order: "hard" | "easy"): BoardRow[] {
  const list = order === "hard" ? stretches : [...stretches].sort((a, b) => a.avgToPar - b.avgToPar || a.course.localeCompare(b.course) || a.from - b.from);
  return list.map((s) => ({ key: `${s.course}#${s.from}`, title: `${shortCourse(s.course)} #${s.from}–${s.to}`, sub: played(s.plays), n: s.avgToPar, value: toPar(s.avgToPar, 2), live: false,
    open: { kind: "holes", title: order === "hard" ? "Hardest stretch" : "Easiest stretch", course: s.course, from: s.from, to: s.to } }));
}

/** Every full 18 on the trip, each player's card (owner 2027-01-02): best or worst first. */
export function roundRows(rounds: RoundHighlight[], order: "best" | "worst"): BoardRow[] {
  const list = order === "best" ? rounds : [...rounds].reverse();
  return list.map((r) => ({ key: String(r.index), title: r.name, sub: `${shortCourse(r.course)}${r.roundNumber ? `  Round ${r.roundNumber}` : ""}`,
    n: r.toPar, value: `${r.total} (${toPar(r.toPar, 0)})`, live: r.live, open: { kind: "round", title: order === "best" ? "Best round" : "Toughest round", index: r.index } }));
}

/** "1", "T2", "T2", "4" (the Records leaderboard rule). */
export const boardPlaces = (rows: BoardRow[]) => placeLabels(rows.map((r) => ({ value: r.n })));
