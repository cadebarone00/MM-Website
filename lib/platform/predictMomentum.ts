import type { CandleRow } from "./predictMovers";
import { SELL_HOLD_MS, type Position } from "./predictBook";
import { sellValue } from "./predictMarket";

/**
 * Predict notifications, round 2, Part 2 (owner 2026-12-21, project_specs.md "Predict notifications, round 2"): the rules
 * for the notifications a price move sets off. Pure, so tests load it; the server reads the candles and wallets
 * (lib/notifications/predictPushes.ts after a bet, lib/notifications/predictMovesServer.ts after a score).
 * Prices are 0–1: a "point" is 0.01.
 */
export const HOUR = 3_600_000;
/** How far back "the day's first price" looks (owner call: the earliest saved price in the last 12 hours). */
export const DAY_WINDOW = 12 * HOUR;
/** Crowd Pile-On's window. */
export const PILE_MS = 20 * 60_000;
/** Rounding slack, so an exact 15-point move counts. */
const EPS = 1e-9;

const rowsOf = (rows: CandleRow[], key: string, outcome: number) =>
  rows.filter((r) => r.bet_key === key && r.outcome === outcome).sort((a, b) => Date.parse(a.bucket) - Date.parse(b.bucket));

/** The price from the open of the first real candle (volume > 0) at/after `since` to the newest close; null when none. */
export function moveSince(rows: CandleRow[], key: string, outcome: number, since: number): { from: number; to: number } | null {
  const mine = rowsOf(rows, key, outcome);
  const first = mine.find((r) => Date.parse(r.bucket) >= since && (r.volume ?? 0) > 0);
  return first ? { from: first.open, to: mine[mine.length - 1].close } : null;
}

/** The day's first price: the open of the earliest candle in the last DAY_WINDOW; null when there's none. */
export function dayStart(rows: CandleRow[], key: string, outcome: number, now: number): number | null {
  return rowsOf(rows, key, outcome).find((r) => Date.parse(r.bucket) >= now - DAY_WINDOW)?.open ?? null;
}

/** #1 Heating Up: up 15+ points within the hour, with 3+ different people betting that side in it. */
export const heatingUp = (move: { from: number; to: number } | null, bettorsLastHour: number) =>
  !!move && move.to - move.from >= 0.15 - EPS && bettorsLastHour >= 3;

/** #3 Fading Fast: a side that was 40%+ falling 15+ points within the hour. */
export const fadingFast = (move: { from: number; to: number } | null) => !!move && move.from >= 0.4 - EPS && move.from - move.to >= 0.15 - EPS;

/** #2 Crowd Pile-On: the bets on one side; 5+ in the last 20 minutes from 3+ people → those people, else null. */
export function pileOn(bets: { profileId: string; at: number }[], now: number): string[] | null {
  const recent = bets.filter((b) => b.at <= now && now - b.at <= PILE_MS);
  const people = [...new Set(recent.map((b) => b.profileId))];
  return recent.length >= 5 && people.length >= 3 ? people : null;
}

/** #5 Your Price Moved (max 2 a day): 40 at a 40-point move from the day's first price, 20 at 20 points, else null. */
export function yourPriceStep(start: number | null, now: number): 20 | 40 | null {
  if (start === null) return null;
  const moved = Math.abs(now - start);
  return moved >= 0.4 - EPS ? 40 : moved >= 0.2 - EPS ? 20 : null;
}

/** #8 Swing Alert: 30+ points from the price you bought at. */
export const swingDue = (boughtAt: number, now: number) => Math.abs(now - boughtAt) >= 0.3 - EPS;

/** #9 Cash Out Window: selling now pays at least 1.5 × what you paid AND at least 50 coins profit. */
export const cashOutDue = (paid: number, value: number) => value >= 1.5 * paid && value - paid >= 50;

/** #14 Upset Watch: a match side (never "Halved") that was 20% or less at the day's first price and is now 50%+. */
export const upsetDue = (start: number | null, now: number, outcomeLabel: string) =>
  outcomeLabel !== "Halved" && start !== null && start <= 0.2 + EPS && now >= 0.5 - EPS;

/** The bets that can still swing or be sold: single (no parlay legs), not settled or sold, with a time. */
export const openSingles = (positions: Position[]): Position[] => positions.filter((p) => !p.legs && !p.settled && typeof p.at === "number");

/**
 * Cash Out Window (#9): one wallet's open bets on pool `key` that would sell now for 1.5× what was paid and 50+ coins
 * profit, with that value. Only bets old enough to sell (SELL_HOLD_MS) and on an outcome `chances` covers.
 */
export function cashOutsIn(book: { positions: Position[] }, key: string, chances: number[], market: { sold: number[]; b: number }, now: number): { outcome: number; at: number; paid: number; value: number }[] {
  return openSingles(book.positions).filter((p) => p.key === key && p.outcome < chances.length && now - p.at! >= SELL_HOLD_MS).flatMap((p) => {
    const value = sellValue(chances, market.sold, market.b, p.outcome, p.shares);
    return cashOutDue(p.paid, value) ? [{ outcome: p.outcome, at: p.at!, paid: p.paid, value }] : [];
  });
}

/** A price as a whole percent: 0.384 → "38%". */
export const pct = (p: number) => `${Math.round(p * 100)}%`;

/** The distinct pools whose prices changed ([] = nothing changed: nothing is read). */
export const movesWorthChecking = (changed: { key: string; outcome: number; price: number }[]): string[] => [...new Set(changed.map((r) => r.key))];

/**
 * #5 Your Price Moved is only about a player's "win the trip" (gross or net) and a round's "low round" prices (owner call
 * 2026-12-21): the words for the pool, else null. Not the No pools, and not the Day / Session versions (their words differ).
 */
export function yourPriceWhat(key: string): string | null {
  if (/^individualWinner(@(net|gross))?$/.test(key)) return "to win the trip";
  if (/^lowRoundToday(@(net|gross))?:r\d+$/.test(key)) return "to shoot the low round";
  return null;
}

/** #14 Upset Watch reads the match winner pool only ("todayMatches:<round>:<match>", outcomes [left, Halved, right]). */
export const isMatchWinnerKey = (key: string) => /^todayMatches:\d+:\d+$/.test(key);

/**
 * Swing Alert's claim key: once per bet per round (owner 2026-12-21: a trip can have more than one round a day). `round`
 * = the round being scored; when it can't be told, the trip's day.
 */
export function swingClaimKey(input: { trip: string; profile: string; key: string; outcome: number; at: number; round: number | null; day: string }): string {
  const { trip, profile, key, outcome, at, round, day } = input;
  const when = round === null ? day : `r${round}`;
  return `predict-swing:${trip}:${profile}:${key}:${outcome}:${at}:${when}`;
}

/**
 * One score = at most one odds push per person (owner 2026-12-21: "got 3 notifications because 3 things changed … even 2
 * is too many"). The words for the grouped push when 2+ odds moves are for the same person. `subject` = the player the
 * odds are about (null = can't tell), `dir` = up (> 0), down (< 0) or either (0); `me` = the person getting it.
 */
export function groupedMoveWords(items: { subject: string | null; dir: number }[], me: string | null): { Title: string; Body: string } {
  const tail = "Tap to see the new odds.";
  const names = [...new Set(items.map((i) => i.subject).filter((s): s is string => !!s))];
  if (names.length === 1 && items.every((i) => i.subject)) {
    const you = names[0] === me, whose = you ? "Your" : `${names[0]}'s`;
    const title = items.every((i) => i.dir < 0) ? `📉 ${whose} odds dropped` : items.every((i) => i.dir > 0) ? `📈 ${whose} odds are up` : `${whose} odds moved`;
    return { Title: title, Body: `${items.length} of ${you ? "your" : whose} Predict odds just moved. ${tail}` };
  }
  const shown = names.map((n) => (n === me ? "You" : n));
  const list = shown.length > 2 ? `${shown.slice(0, 2).join(", ")} + ${shown.length - 2} more` : shown.join(", ");
  return { Title: "Predict odds just moved", Body: list ? `${list}. ${tail}` : `${items.length} Predict odds just moved. ${tail}` };
}

/** A push a price-move rule decided on, held until the end of the score (owner 2026-12-21: one push per person). */
export type HeldPush = { kind: string; values: Record<string, string | number>; subject: string | null; dir: number; size: number };

/**
 * What each person gets after one score: 1 held push → it, as it is; 2+ → one "predictMovesGrouped" push that opens the
 * biggest move. `nameOf` = profile id → name (to say "your" to the player the odds are about).
 */
export function planMoveSends(held: Map<string, HeldPush[]>, nameOf: Map<string, string | null>): { to: string; kind: string; values: Record<string, string | number> }[] {
  return [...held].filter(([, list]) => list.length).map(([to, list]) => {
    if (list.length === 1) return { to, kind: list[0].kind, values: list[0].values };
    const top = [...list].sort((x, y) => y.size - x.size)[0];
    return { to, kind: "predictMovesGrouped", values: { Bet: top.values.Bet, Outcome: top.values.Outcome, ...groupedMoveWords(list, nameOf.get(to) ?? null) } };
  });
}
