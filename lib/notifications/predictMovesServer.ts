import "server-only";
import { tripToday } from "@/lib/platform/tripScoringServer";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import type { Pool } from "@/lib/platform/predictPools";
import { encodeBetKey } from "@/lib/platform/predictBetLink";
import { recentCandles, tripWallets } from "@/lib/platform/predictBookServer";
import {
  cashOutsIn, DAY_WINDOW, dayStart, fadingFast, HOUR, isMatchWinnerKey, moveSince, movesWorthChecking, openSingles, pct,
  planMoveSends, swingClaimKey, swingDue, upsetDue, yourPriceStep, yourPriceWhat, type HeldPush,
} from "@/lib/platform/predictMomentum";
import { betAbout } from "@/lib/platform/predictBetPushes";
import { claim, labels, pickWords, predictMembers, sendPredict } from "./predictPushes.ts";
import { inBackground } from "./background.ts";

type Changed = { key: string; outcome: number; price: number };
type Kind = Parameters<typeof sendPredict>[0]["kind"];
type Held = HeldPush & { kind: Kind };
const fmt = (coins: number) => Math.round(coins).toLocaleString("en-US");

/**
 * Predict notifications, round 2, Part 2 (owner 2026-12-21): after the server works the odds out again from a score
 * (refreshPredictOdds) and some prices changed — #3 Fading Fast, #5 Your Price Moved, #8 Swing Alert, #9 Cash Out Window,
 * #14 Upset Watch. One wallet read and one candle read of the changed pools' last hour, plus the last 12 hours of only the
 * few pools that need the day's first price; nothing at all when no price changed. `round` = the round being scored (Swing Alert is once per bet per round), null when it can't be told.
 * Runs after the reply, never throws; every send is claimed once and goes through the 3-an-hour cap. One score = at most one
 * push per person (owner 2026-12-21): 2+ for the same person become one grouped push (predictMovesGrouped).
 */
export function pushPredictMoves(input: { trip: SavedGolfTrip; pools: Pool[]; flow: Record<string, number[]>; b: number; changed: Changed[]; round: number | null }): void {
  const keys = movesWorthChecking(input.changed);
  if (!keys.length) return;
  inBackground(async () => {
    const { trip, flow, b, changed, round } = input;
    const tripId = trip.trip.id, now = Date.now();
    // "Once a day" = the trip's own day (owner 2026-12-21), not UTC.
    const day = await tripToday(tripId).catch(() => new Date(now).toISOString().slice(0, 10));
    const pools = new Map(input.pools.map((p) => [p.key, p]));
    const members = predictMembers(trip), everyone = members.map((m) => m.profileId);
    // Candles oldest first, so a read cut short (5 pages) keeps the earliest prices, the ones these rules start from; the
    // price now is the changed price itself. A live round changes hundreds of prices a minute, so the 12-hour read is only
    // for the few pools that need the day's first price (Your Price Moved, Upset Watch).
    const dayKeys = keys.filter((k) => yourPriceWhat(k) || isMatchWinnerKey(k));
    const [rows, dayRows, wallets] = await Promise.all([
      recentCandles(tripId, keys, now - HOUR), dayKeys.length ? recentCandles(tripId, dayKeys, now - DAY_WINDOW) : Promise.resolve([]), tripWallets(tripId)]);
    const pickOf = (key: string, outcome: number) => pickWords(key, outcome, labels(pools, key));
    const link = (key: string, outcome: number) => ({ Bet: encodeBetKey(key), Outcome: outcome });
    // Who the odds are about: the player in the pick's words, else the outcome's label ("Tristan", "Cade & Ty").
    const subjectOf = (key: string, outcome: number) => {
      const l = labels(pools, key);
      return betAbout(key, outcome, l.outcomes, l.baseOutcomes)?.player ?? l.outcomes?.[outcome] ?? null;
    };
    const held = new Map<string, Held[]>();
    const hold = (to: (string | null)[], h: Held) => { for (const id of to) if (id) held.set(id, [...(held.get(id) ?? []), h]); };

    // Fading Fast (#3): a 40%+ side down 15+ points within the hour, to everyone. Not a decided pool (that's a result) and
    // never "Halved".
    for (const r of changed) {
      const pool = pools.get(r.key);
      if (!pool || pool.done || pool.outcomes[r.outcome] === "Halved") continue;
      const since = moveSince(rows, r.key, r.outcome, now - HOUR), move = since ? { from: since.from, to: r.price } : null;
      if (move && fadingFast(move) && await claim(`predict-fade:${tripId}:${r.key}:${r.outcome}:${day}`)) {
        hold(everyone, { kind: "predictFading", values: { ...link(r.key, r.outcome), Pick: pickOf(r.key, r.outcome), From: pct(move.from), To: pct(move.to) }, subject: subjectOf(r.key, r.outcome), dir: -1, size: move.from - move.to });
      }
    }

    // Your Price Moved (#5): the player's own "win the trip" / "low round" odds, 20 then 40 points from the day's first
    // price, at most 2 a day and one per refresh (the biggest move: a net trip's gross and net prices move together).
    const yours = changed.flatMap((r) => {
      const what = yourPriceWhat(r.key), player = pools.get(r.key)?.outcomes[r.outcome];
      const to = player ? members.find((m) => m.displayName === player)?.profileId ?? undefined : undefined;
      const start = dayStart(dayRows, r.key, r.outcome, now);
      return what && to && start !== null ? [{ ...r, what, to, start, player: player! }] : [];
    }).sort((x, y) => Math.abs(y.price - y.start) - Math.abs(x.price - x.start));
    const told = new Set<string>();
    for (const r of yours) {
      const { what, to, start, player } = r, step = yourPriceStep(start, r.price);
      if (told.has(to) || !step || !await claim(`predict-yourprice:${tripId}:${to}:${r.key}:${day}:${step}`)) continue;
      told.add(to);
      if (step === 40) await claim(`predict-yourprice:${tripId}:${to}:${r.key}:${day}:20`); // a jump straight to 40 uses up the 20 too
      if (await claim(`predict-yourprice-day:${tripId}:${to}:${day}:1`) || await claim(`predict-yourprice-day:${tripId}:${to}:${day}:2`)) {
        hold([to], { kind: "predictYourPrice", values: { ...link(r.key, r.outcome), What: what, From: pct(start), To: pct(r.price) }, subject: player, dir: Math.sign(r.price - start), size: Math.abs(r.price - start) });
      }
    }

    // Swing Alert (#8) and Cash Out Window (#9): everyone's own open bets on the pools that moved.
    const priceOf = new Map(changed.map((r) => [`${r.key}#${r.outcome}`, r.price]));
    for (const w of wallets ?? []) {
      for (const p of openSingles(w.book.positions)) {
        const price = priceOf.get(`${p.key}#${p.outcome}`);
        if (price === undefined || !(p.shares > 0)) continue;
        const bought = p.paid / p.shares;
        if (swingDue(bought, price) && await claim(swingClaimKey({ trip: tripId, profile: w.profileId, key: p.key, outcome: p.outcome, at: p.at!, round, day }))) {
          hold([w.profileId], { kind: "predictSwing", values: { ...link(p.key, p.outcome), Pick: pickOf(p.key, p.outcome), From: pct(bought), To: pct(price) }, subject: subjectOf(p.key, p.outcome), dir: Math.sign(price - bought), size: Math.abs(price - bought) });
        }
      }
      for (const key of keys) {
        const pool = pools.get(key);
        if (!pool || pool.done) continue; // a decided pool isn't sold, it pays out
        for (const c of cashOutsIn(w.book, key, pool.chances, { sold: flow[key] ?? [], b }, now)) {
          if (await claim(`predict-cashout:${tripId}:${w.profileId}:${key}:${c.outcome}:${c.at}`)) {
            hold([w.profileId], { kind: "predictCashOut", values: { ...link(key, c.outcome), Pick: pickOf(key, c.outcome), Profit: fmt(c.value - c.paid), Value: fmt(c.value) }, subject: subjectOf(key, c.outcome), dir: 0, size: 0 });
          }
        }
      }
    }

    // Upset Watch (#14): a match side that was 20% or less at the day's first price and is now the favourite. Not once the
    // match is decided (that's the result, not a watch).
    for (const r of changed) {
      const pool = pools.get(r.key), label = pool?.outcomes[r.outcome];
      if (!isMatchWinnerKey(r.key) || !label || pool?.done) continue;
      const start = dayStart(dayRows, r.key, r.outcome, now);
      if (start !== null && upsetDue(start, r.price, label) && await claim(`predict-upset:${tripId}:${r.key}:${r.outcome}:${day}`)) {
        hold(everyone, { kind: "predictUpset", values: { ...link(r.key, r.outcome), Pick: label, From: pct(start), To: pct(r.price) }, subject: label, dir: 1, size: r.price - start });
      }
    }

    // Send: one held push goes as it is; 2+ for the same person become one grouped push that opens the biggest move.
    const nameOf = new Map(members.map((m) => [m.profileId as string, m.displayName]));
    for (const p of planMoveSends(held, nameOf)) await sendPredict({ trip, to: [p.to], kind: p.kind as Kind, values: p.values });
  });
}
