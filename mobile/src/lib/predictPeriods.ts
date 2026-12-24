/**
 * Predict's periods (owner 2026-12-24): the same bet for the whole Trip, a Day and a Round is one group. The main Predict
 * screen shows each group once; its pick page has Trip, Day and Round tabs with a row per day / round.
 * Design: docs/superpowers/specs/2026-12-24-predict-pick-page-periods-design.md
 */
export type PeriodScope = "trip" | "day" | "round";
export type PeriodState = "done" | "live" | "upcoming";
/** The part of a bet the rules read. `round`: the round it is for (0-based), null for a trip bet. */
export type PeriodMarket = { bet: string; span?: { kind: "day" | "session"; n: number }; round: number | null };
/** n: 0 for the trip, the day number (1-based) for a day, the round index (0-based) for a round. */
export type Period<M> = { scope: PeriodScope; n: number; state: PeriodState; market: M };
export type BetGroup<M> = { bet: string; periods: Period<M>[]; main: Period<M> };
export type PeriodContext = { dayOf: (round: number) => number; twoPerDay: boolean; roundState: (round: number) => PeriodState;
  /** Every round of the trip (indexes). Left out: the rounds the bets themselves name. */ rounds?: number[] };

const ORDER: PeriodScope[] = ["trip", "day", "round"];

/** A day: done when all its rounds are, live when any has started, else upcoming. */
export function dayState(rounds: number[], roundState: (round: number) => PeriodState): PeriodState {
  const states = rounds.map(roundState);
  return states.length && states.every((s) => s === "done") ? "done" : states.some((s) => s !== "upcoming") ? "live" : "upcoming";
}

/** One group per bet (in the order bets first appear), each with its periods: trip, then days, then rounds. */
export function groupBets<M extends PeriodMarket>(markets: M[], ctx: PeriodContext): BetGroup<M>[] {
  const rounds = ctx.rounds ?? [...new Set(markets.flatMap((m) => (m.span?.kind === "session" ? [m.span.n] : !m.span && m.round !== null ? [m.round] : [])))];
  const byBet = new Map<string, M[]>();
  for (const m of markets) byBet.set(m.bet, [...(byBet.get(m.bet) ?? []), m]);
  return [...byBet].map(([bet, list]) => {
    const periods: Period<M>[] = [];
    const dayBets = new Set(list.flatMap((m) => (m.span?.kind === "day" ? [m.span.n] : [])));
    for (const market of list) {
      if (market.span?.kind === "day") { const n = market.span.n; periods.push({ scope: "day", n, state: dayState(rounds.filter((r) => ctx.dayOf(r) === n), ctx.roundState), market }); continue; }
      const r = market.span?.kind === "session" ? market.span.n : market.round;
      if (r === null) { periods.push({ scope: "trip", n: 0, state: "upcoming", market }); continue; }
      const state = ctx.roundState(r), day = ctx.dayOf(r);
      if (ctx.twoPerDay) periods.push({ scope: "round", n: r, state, market });
      // A one-round day's bets are that round's.
      if (!ctx.twoPerDay || (!dayBets.has(day) && rounds.filter((x) => ctx.dayOf(x) === day).length <= 1)) periods.push({ scope: "day", n: day, state, market });
    }
    periods.sort((a, b) => ORDER.indexOf(a.scope) - ORDER.indexOf(b.scope) || a.n - b.n);
    const main = periods.find((p) => p.scope === "trip") ?? openPeriod(periods, tabsOf(periods)[0])!;
    return { bet, periods, main };
  });
}

/** The tabs a bet's pick page shows, in order. */
export function tabsOf(periods: Period<unknown>[]): PeriodScope[] {
  return ORDER.filter((scope) => periods.some((p) => p.scope === scope));
}

/** The period a tab opens on: the live one, else the next one up, else the last. */
export function openPeriod<M>(periods: Period<M>[], scope: PeriodScope): Period<M> | undefined {
  const own = periods.filter((p) => p.scope === scope);
  return own.find((p) => p.state === "live") ?? own.find((p) => p.state === "upcoming") ?? own[own.length - 1];
}

export function periodLabel(p: { scope: PeriodScope; n: number }): string {
  return p.scope === "trip" ? "Trip" : p.scope === "day" ? `Day ${p.n}` : `Round ${p.n + 1}`;
}

/** A row's tag. Only the next one on deck says UPCOMING (owner 2026-12-08); later ones have none. */
export function periodTag(periods: Period<unknown>[], p: Period<unknown>): "LIVE" | "UPCOMING" | "FINAL" | null {
  if (p.scope === "trip") return null;
  if (p.state === "done") return "FINAL";
  if (p.state === "live") return "LIVE";
  return periods.find((x) => x.scope === p.scope && x.state === "upcoming") === p ? "UPCOMING" : null;
}

/** A period's name for keeping track of which row is open: "round:2". */
export const periodKey = (p: { scope: PeriodScope; n: number }): string => `${p.scope}:${p.n}`;

/** Where that period sits in the list now (the list changes as bets arrive); the first one when it's gone. */
export function periodIndex(periods: { scope: PeriodScope; n: number }[], key: string): number {
  return Math.max(0, periods.findIndex((p) => periodKey(p) === key));
}

/** A bet's other version on the same pick page (its Net / Gross, or Highest / Lowest side): "Cam (Net)". */
export const tagLabel = (label: string, tag: string): string => `${label} (${tag})`;

/** The label and its version tag back apart. */
export function splitTag(label: string): { label: string; tag: string | undefined } {
  const m = /^(.*) \(([^()]+)\)$/.exec(label);
  return m ? { label: m[1], tag: m[2] } : { label, tag: undefined };
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];

/** When a bet starts, written out (owner 2026-12-24): "Wednesday, Jan. 6 at 7:26 AM"; just the day when no tee time is set. */
export function startsText(date: string, tee: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return "";
  const year = Number(m[1]), month = Number(m[2]), day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return "";
  const text = `${WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]}, ${MONTHS[month - 1]} ${day}`;
  return tee ? `${text} at ${tee}` : text;
}

/** A bet's picks in the order they're listed (owner 2026-12-24): best odds (highest chance) first; equal ones keep their order. */
export function bestFirst(chances: number[]): number[] {
  return chances.map((_, i) => i).sort((a, b) => chances[b] - chances[a] || a - b);
}
