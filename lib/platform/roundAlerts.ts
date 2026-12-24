/**
 * Round alerts (Part 2 of docs/superpowers/specs/2026-12-23-round-sheet-share-follow-like-design.md, plan
 * docs/superpowers/plans/2026-12-24-round-alerts.md): which alerts a golfer's card has earned after the newest hole saved.
 * Pure: the server passes the card, the golfer's baseline and the alerts already sent this round, then claims and sends.
 *
 * Owner rules (2026-12-23/24):
 * - Pace = course par + round(to par so far ÷ holes played × 18), from 6 holes played, 18-hole rounds with every par known.
 * - 59 Watch: pace ≤ 59. PR Watch: pace below their best 18 (strokes), 5+ saved 18-hole rounds. Both on → only 59.
 * - Holes 6–13: one start alert, coming back on is quiet. Holes 14–18: a start if none yet, an update every hole on
 *   watch, one close call when they drop off (only if they were on the hole before), then that watch is done.
 * - Followers only: birdie streaks (3+ in a row, one per extra birdie), eagles, aces / albatrosses, the turn, running hot
 *   or struggling against their scoring average (±3, once each, struggling never on 16–18 or when switched off).
 * - Only the newest hole counts (a batch save sends no stale big plays). Turn / hot / struggling wait for a hole with
 *   nothing else to say, so one hole never buzzes twice (my call, spec "pacing").
 */
export type AlertHole = { hole: number; par: number | null; strokes: number | null };
export type Baseline = { averageToPar: number | null; scoringAverage: number | null; best: number | null; eighteens: number };
export type RoundAlertKind = "watch59Start" | "watch59Update" | "watch59Close" | "watchPrStart" | "watchPrUpdate" | "watchPrClose"
  | "birdieStreak" | "eagle" | "albatross" | "holeInOne" | "turn" | "hot" | "struggling";
export type RoundAlert = { event: string; kind: RoundAlertKind; audience: "everyone" | "followers"; values: Record<string, string> };

const MIN_PACE_HOLES = 6;
const LAST_STRETCH = 14;
const MIN_ROUNDS = 5;
const SWING = 3;
/** Birdie streaks start at 3 in a row (owner 2026-12-24: the same as the trip Highlights, whose wording they use). */
const STREAK_MIN = 3;

const played = (holes: AlertHole[]) => holes.filter((h) => typeof h.strokes === "number");
const full18 = (holes: AlertHole[]) => holes.length === 18 && holes.every((h) => typeof h.par === "number");
const toParOf = (holes: AlertHole[]) => played(holes).reduce((t, h) => t + (h.strokes! - (h.par ?? 0)), 0);
export const toParText = (n: number) => (n === 0 ? "E" : n > 0 ? `+${n}` : `−${Math.abs(n)}`);

/** The score they're on pace for, or null (under 6 holes, a 9-hole card, or a par unknown). */
export function onPaceFor(holes: AlertHole[]): number | null {
  const done = played(holes);
  if (!full18(holes) || done.length < MIN_PACE_HOLES) return null;
  const coursePar = holes.reduce((t, h) => t + (h.par ?? 0), 0);
  return coursePar + Math.round((toParOf(holes) / done.length) * 18);
}

export function dueAlerts(input: { name: string; holes: AlertHole[]; newest: number; baseline: Baseline | null; sent: Set<string>; strugglingOff: boolean }): RoundAlert[] {
  const { name, holes, newest, baseline, sent, strugglingOff } = input;
  const out: RoundAlert[] = [];
  const index = holes.findIndex((h) => h.hole === newest);
  const hole = holes[index];
  if (!hole || typeof hole.strokes !== "number") return out;
  const thru = played(holes).length;
  const toPar = toParOf(holes);
  const total = played(holes).reduce((t, h) => t + h.strokes!, 0);
  const values = (more: Record<string, string> = {}) => ({ Player: name, ToPar: toParText(toPar), Thru: String(thru), Hole: String(newest), ...more });
  const once = (event: string) => !sent.has(event);

  // Big plays on the newest hole (followers).
  if (typeof hole.par === "number") {
    const diff = hole.strokes - hole.par;
    if (hole.strokes === 1 || diff <= -3) {
      if (once(`ace:${newest}`)) out.push({ event: `ace:${newest}`, kind: hole.strokes === 1 ? "holeInOne" : "albatross", audience: "followers", values: values({ Par: String(hole.par), Strokes: String(hole.strokes) }) });
    } else if (diff === -2) {
      if (once(`eagle:${newest}`)) out.push({ event: `eagle:${newest}`, kind: "eagle", audience: "followers", values: values({ Par: String(hole.par), Strokes: String(hole.strokes) }) });
    } else if (diff === -1) {
      // In the order played: back from this hole, wrapping 1 → 18, so a shotgun start on 10 still counts 18, 1, 2.
      let streak = 0;
      for (let k = 0; k < holes.length; k++) {
        const h = holes[(index - k + holes.length) % holes.length];
        if (typeof h.strokes !== "number" || typeof h.par !== "number" || h.strokes - h.par > -1) break;
        streak++;
      }
      if (streak >= STREAK_MIN && once(`birdies:${newest}`)) {
        out.push({ event: `birdies:${newest}`, kind: "birdieStreak", audience: "followers", values: values({ Streak: String(streak) }) });
      }
    }
  }

  // 59 Watch, then PR Watch (everyone who cares).
  const pace = onPaceFor(holes);
  const before = onPaceFor(holes.map((h) => (h.hole === newest ? { ...h, strokes: null } : h)));
  const canPr = !!baseline && baseline.eighteens >= MIN_ROUNDS && baseline.best !== null;
  const watches = [
    { id: "w59", on: (p: number | null) => p !== null && p <= 59, kinds: ["watch59Start", "watch59Update", "watch59Close"] as const },
    { id: "pr", on: (p: number | null) => canPr && p !== null && p < baseline!.best!, kinds: ["watchPrStart", "watchPrUpdate", "watchPrClose"] as const },
  ];
  const on59 = watches[0].on(pace);
  for (const w of watches) {
    if (sent.has(`${w.id}:close`)) continue;
    if (w.id === "pr" && on59) continue; // 59 wins
    const more = { Pace: pace === null ? "" : String(pace), Best: baseline?.best ? String(baseline.best) : "" };
    if (w.on(pace)) {
      if (once(`${w.id}:start`)) out.push({ event: `${w.id}:start`, kind: w.kinds[0], audience: "everyone", values: values(more) });
      else if (thru >= LAST_STRETCH && once(`${w.id}:h${thru}`)) out.push({ event: `${w.id}:h${thru}`, kind: w.kinds[1], audience: "everyone", values: values(more) });
    } else if (thru >= LAST_STRETCH && w.on(before) && sent.has(`${w.id}:start`)) {
      const what = typeof hole.par === "number" ? scoreName(hole.strokes - hole.par) : "score";
      out.push({ event: `${w.id}:close`, kind: w.kinds[2], audience: "everyone", values: values({ ...more, Shot: what }) });
    }
  }

  // Quiet ones (followers): only on a hole with nothing else to say.
  if (out.length || !full18(holes)) return out;
  // The turn: the first nine played is done (front, or the back on a shotgun start). Waits for a quiet hole, never lost.
  const front = holes.slice(0, 9), back = holes.slice(9);
  const nine = played(front).length === 9 ? front : played(back).length === 9 ? back : null;
  if (nine && thru < 18 && once("turn")) {
    const nineTotal = nine.reduce((t, h) => t + h.strokes!, 0);
    out.push({ event: "turn", kind: "turn", audience: "followers", values: values({ Score: `${nineTotal} (${toParText(toParOf(nine))})` }) });
    return out;
  }
  if (baseline && baseline.averageToPar !== null && baseline.eighteens >= MIN_ROUNDS && thru >= MIN_PACE_HOLES) {
    const expected = (baseline.averageToPar / 18) * thru;
    const average = baseline.scoringAverage === null ? "" : String(Math.round(baseline.scoringAverage));
    // Owner 2026-12-24 (no doubles): a 59 / PR Watch already says it, so no "Running hot" while one is on.
    const watching = ["w59", "pr"].some((id) => sent.has(`${id}:start`) && !sent.has(`${id}:close`));
    if (toPar - expected <= -SWING && !watching && once("hot")) out.push({ event: "hot", kind: "hot", audience: "followers", values: values({ Average: average }) });
    else if (toPar - expected >= SWING && thru < 16 && !strugglingOff && once("struggling")) out.push({ event: "struggling", kind: "struggling", audience: "followers", values: values({ Average: average }) });
  }
  return out;
}

/** "a bogey", "a double", "a par": for the close call ("A bogey on 17 ends …"). */
function scoreName(diff: number): string {
  if (diff <= -2) return "an eagle";
  if (diff === -1) return "a birdie";
  if (diff === 0) return "a par";
  if (diff === 1) return "a bogey";
  if (diff === 2) return "a double";
  return "a big number";
}
