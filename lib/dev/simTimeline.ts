/**
 * Trip simulator timeline (docs/superpowers/specs/2026-12-14-trip-results-engine-design.md → Project 2, owner
 * 2026-12-14): a made-up 4-day, 6-round trip — Day 1 = Round 1 · Day 2 = Rounds 2 + 3 · Day 3 = Rounds 4 + 5 ·
 * Day 4 = Round 6 — and the 22 stops the simulator can show: Week before, Day before, each round's Before / Live /
 * After, Day after, Week after. Pure.
 */
export type SimPhase = "before" | "live" | "after";
export type SimMoment = { kind: "weekBefore" | "dayBefore" | "dayAfter" | "weekAfter" } | { kind: "round"; round: number; phase: SimPhase };

export const SIM_DAYS = 4;
export const SIM_SCHEDULE: { round: number; day: number; slot: 0 | 1 }[] = [
  { round: 1, day: 0, slot: 0 }, { round: 2, day: 1, slot: 0 }, { round: 3, day: 1, slot: 1 },
  { round: 4, day: 2, slot: 0 }, { round: 5, day: 2, slot: 1 }, { round: 6, day: 3, slot: 0 },
];
const PHASES: SimPhase[] = ["before", "live", "after"];
const PHASE_LABEL: Record<SimPhase, string> = { before: "Before", live: "Live", after: "After" };
const OTHER_ROUND_GAP = 5 * 60;
const GROUP_GAP = 10;
const LAST_TEE = 23 * 60 + 50;

/** Every stop, in order. */
export function simMoments(): SimMoment[] {
  return [
    { kind: "weekBefore" }, { kind: "dayBefore" },
    ...SIM_SCHEDULE.flatMap(({ round }) => PHASES.map((phase): SimMoment => ({ kind: "round", round, phase }))),
    { kind: "dayAfter" }, { kind: "weekAfter" },
  ];
}

const same = (a: SimMoment, b: SimMoment) => a.kind === b.kind && (a.kind !== "round" || (b.kind === "round" && a.round === b.round && a.phase === b.phase));

/** One stop earlier / later; stays put at either end. */
export function stepMoment(m: SimMoment, by: 1 | -1): SimMoment {
  const all = simMoments();
  const at = all.findIndex((s) => same(s, m));
  return all[Math.max(0, Math.min(all.length - 1, (at < 0 ? 0 : at) + by))];
}

const dayOf = (round: number) => SIM_SCHEDULE.find((r) => r.round === round)?.day ?? 0;

export function momentLabel(m: SimMoment): string {
  if (m.kind === "round") return `Day ${dayOf(m.round) + 1} · Round ${m.round} · ${PHASE_LABEL[m.phase]}`;
  return { weekBefore: "Week before", dayBefore: "Day before", dayAfter: "Day after", weekAfter: "Week after" }[m.kind];
}

/** A round at this stop: finished, about to start, under way, or not played yet. */
export function roundStatus(round: number, m: SimMoment): "final" | "before" | "live" | "unplayed" {
  if (m.kind === "weekBefore" || m.kind === "dayBefore") return "unplayed";
  if (m.kind === "dayAfter" || m.kind === "weekAfter") return "final";
  if (round < m.round) return "final";
  if (round > m.round) return "unplayed";
  return m.phase === "after" ? "final" : m.phase;
}

const datePlus = (date: string, days: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };

/** The trip's first day and which trip day today is (null when today isn't a trip day). */
export function simCalendar(m: SimMoment, today: string): { start: string; todayDay: number | null } {
  if (m.kind === "round") { const day = dayOf(m.round); return { start: datePlus(today, -day), todayDay: day }; }
  const offset = { weekBefore: 7, dayBefore: 1, dayAfter: -SIM_DAYS, weekAfter: -10 }[m.kind];
  return { start: datePlus(today, offset), todayDay: null };
}

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const toHhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/**
 * Today's tee times by round ("HH:mm" per group), from the phone's clock: the picked round's first group tees off
 * 30 minutes from now (Before), 2 hours ago (Live) or 5 hours ago (After); the day's other round is 5 hours later
 * (morning picked) or earlier (afternoon picked); groups 10 minutes apart. The whole day slides to stay on the
 * calendar day (00:00–23:50) in order. Empty outside a round stop.
 */
export function simTeeTimes(m: SimMoment, nowLocal: string, groups: number): Record<number, string[]> {
  if (m.kind !== "round") return {};
  const picked = SIM_SCHEDULE.find((r) => r.round === m.round)!;
  const offset = { before: 30, live: -120, after: -300 }[m.phase];
  const first = Math.floor((toMin(nowLocal) + offset) / 10) * 10;
  const firsts = new Map<number, number>([[picked.round, first]]);
  for (const other of SIM_SCHEDULE.filter((r) => r.day === picked.day && r.round !== picked.round)) {
    firsts.set(other.round, first + (other.slot > picked.slot ? OTHER_ROUND_GAP : -OTHER_ROUND_GAP));
  }
  const count = Math.max(1, groups);
  const all = [...firsts.values()].flatMap((start) => Array.from({ length: count }, (_, g) => start + g * GROUP_GAP));
  const lo = Math.min(...all), hi = Math.max(...all);
  const shift = lo < 0 ? -lo : hi > LAST_TEE ? LAST_TEE - hi : 0;
  return Object.fromEntries([...firsts.entries()].sort((a, b) => a[0] - b[0])
    .map(([round, start]) => [round, Array.from({ length: count }, (_, g) => toHhmm(start + shift + g * GROUP_GAP))]));
}
