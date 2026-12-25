import type { TripCardInfo } from "../../../lib/platform/tripCardInfo.ts";

/**
 * My Trips card → which lines show under the name, for this trip's setup (project_specs.md "My Trips cards show what's
 * really happening on each trip"). Kept apart from the drawing so a test can run every mix. Every line kind has one
 * fixed height in TripCard, so a card never jumps when its info arrives.
 */
export type TripPhase = "live" | "upcoming" | "past";

export type CardLine =
  /** Two words side by side (team names + records, the leader + my place). `underPar` = the left note shows red. */
  | { kind: "pair"; left: string; leftNote?: string; underPar?: boolean; right: string; rightNote?: string; grey?: boolean }
  /**
   * Left · % bar · right (Predict on). `chance` = the LEFT side's chance; null = no odds worked out yet (greyed).
   * `twoSided`: the Golf tab's team board bar (WinBar: leader's % with ‹ / ›, filling out from the middle in team
   * colors); otherwise a plain left-to-right bar (my chance against a whole field). A pairs match stacks its names.
   */
  | { kind: "odds"; left: string | string[]; right: string | string[]; chance: number | null; rightChance?: number | null; label: string; twoSided: boolean; big?: boolean;
      /** "Proj 17½" beside each team's points (owner 2026-12-21), Predict on only. */ proj?: [string, string] }
  /** Left · middle word · right, no bar (Predict off). Several names stack, like the odds line. */
  | { kind: "versus"; left: string | string[]; middle: string; right: string | string[]; big?: boolean; grey?: boolean;
      /** A live match score in the middle: the side that's up. The card points an arrow at it, in its team colour. */ lead?: "left" | "right" }
  /** A prediction bar on its own line (my match's, under its names). `chance` = the LEFT side's; null = none yet (grey). */
  | { kind: "bar"; chance: number | null; rightChance?: number | null; label: string }
  /** The next match heading ("Next Match · R2 · …"). */
  | { kind: "label"; text: string; /** Centered (my match's format and tee time). */ center?: boolean }
  /** One greyed sentence ("Matches not set yet"). */
  | { kind: "note"; text: string };

export const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
const pts = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
/** One first name, or a pair's first names stacked (one on top of the other). */
/** A match side as its match box names it: one name, or a pair's names stacked. */
const boxNames = (names: string[]) => (names.length > 1 ? names : names[0] ?? "");
const underPar = (score: string) => /^[−-]/.test(score.trim());

/**
 * Row 2, under the trip's name: where it is. Just that (owner 2026-12-24: no " · Fourball · You 3rd" after it; the format
 * is over my match now).
 */
export function cardMeta(destination: string | null, _info?: TripCardInfo): string {
  return destination ?? "";
}

export function cardLines(info: TripCardInfo | undefined, phase: TripPhase): CardLine[] {
  if (!info || info.competition === "none") return [];
  const lines: CardLine[] = [];

  if (info.competition === "individual") {
    const me = info.individual;
    // Owner 2026-11-30: the leader (score red when under par) on the left, my place on the right.
    lines.push(me?.place
      ? { kind: "pair", left: me.leader ? `Leader ${me.leader.name}` : "", leftNote: me.leader ? ` ${me.leader.score}` : undefined, underPar: !!me.leader && underPar(me.leader.score), right: `${ordinal(me.place)} of ${me.of}` }
      : { kind: "pair", left: "No scores yet", right: "", grey: true });
    if (info.predict) lines.push({ kind: "odds", left: "You", right: "", chance: me?.chance ?? null, label: "chance I win the trip", twoSided: false });
    return lines;
  }

  if (info.teamFormat === "2 Teams" || info.teamFormat === null) {
    const t = info.twoTeams;
    if (!t) {
      lines.push({ kind: "pair", left: "Teams not picked yet", right: "", grey: true });
      lines.push(info.predict ? { kind: "odds", left: "–", right: "–", chance: null, label: "chance my team wins the trip", twoSided: true, big: true }
        : { kind: "versus", left: "–", middle: "", right: "–", big: true, grey: true });
    } else {
      // Just the team names (owner 2026-12-21: no "(3-1)" win-loss record on 2 Teams cards; points + Proj say it).
      lines.push({ kind: "pair", left: t.names[0], right: t.names[1] });
      lines.push(info.predict ? { kind: "odds", left: pts(t.points[0]), right: pts(t.points[1]), chance: t.chance, rightChance: t.rightChance ?? null, label: "chance my team wins the trip", twoSided: true, big: true, ...(t.projected ? { proj: [`Proj ${pts(t.projected[0])}`, `Proj ${pts(t.projected[1])}`] as [string, string] } : {}) }
        : { kind: "versus", left: pts(t.points[0]), middle: "points", right: pts(t.points[1]), big: true });
    }
  } else {
    const g = info.group;
    if (!g) lines.push({ kind: "pair", left: "Teams not picked yet", right: "", grey: true });
    else lines.push({ kind: "pair", left: g.names, right: g.place ? `${ordinal(g.place)} of ${g.of}` : "No scores yet", rightNote: g.points !== null ? ` · ${pts(g.points)} pts` : undefined });
    if (info.predict) lines.push({ kind: "odds", left: "My team", right: "", chance: g?.chance ?? null, label: "chance my team wins the trip", twoSided: false });
  }

  // A finished trip has no match to show.
  if (phase !== "past") {
    const next = info.next;
    const grouped = info.teamFormat !== null && info.teamFormat !== "2 Teams";
    // My match, as a snapshot of its match box (owner 2026-12-24): over it the format and the tee time (no "Next Match",
    // round or match number); then each side's names as the box has them (a pair's one on top of the other) with "vs"
    // between them, or the score while it's being played. The tee time and the score wait on the server sending them.
    lines.push({ kind: "label", text: next ? [next.format, next.teeTime].filter(Boolean).join("  ") || "My Match" : grouped ? "Next Round" : "My Match", ...(grouped ? {} : { center: true }) });
    if (!next) lines.push({ kind: "note", text: grouped ? "Rounds not set yet" : "Matches not set yet" });
    else if (next.theirs.length) {
      lines.push({ kind: "versus", left: boxNames(next.mine), middle: next.score || "vs", right: boxNames(next.theirs), ...(next.score && next.leader ? { lead: next.leader === "mine" ? "left" as const : "right" as const } : {}) });
      // The match's own prediction line under it (Predict on).
      if (info.predict) lines.push({ kind: "bar", chance: next.chance, rightChance: next.rightChance ?? null, label: "chance I win my match" });
    }
    // A 3-Ball / 4-Ball round has no one-on-one opponent: my group's names in a line.
    else lines.push({ kind: "versus", left: next.mine.map((n) => n.split(/\s+/)[0]).join("  "), middle: "", right: "" });
  }
  return lines;
}
