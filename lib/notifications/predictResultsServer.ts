import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { tripToday } from "@/lib/platform/tripScoringServer";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { splitNoKey, type Pool } from "@/lib/platform/predictPools";
import { encodeBetKey } from "@/lib/platform/predictBetLink";
import { recentCandles, tripWallets } from "@/lib/platform/predictBookServer";
import type { Book } from "@/lib/platform/predictBook";
import type { CandleRow } from "@/lib/platform/predictMovers";
import { walletPnl } from "@/lib/platform/predictLeaderboard";
import { DAY_WINDOW, pct } from "@/lib/platform/predictMomentum";
import { badBeat, calledIt, decidedFor, decidedId, hotHandLevel, newlyDecided, passes, settledMessage, winStreak, type DecidedItem } from "@/lib/platform/predictResults";
import { claim, labels, pickWords, predictMembers, sendPredict } from "./predictPushes.ts";
import { inBackground } from "./background.ts";

/** The claim that says a trip's pool was decided (its sent_at = when): read back here and by Biggest Winner of the Day. */
export const decidedPrefix = (tripId: string) => `predict-decided:${tripId}:`;
/**
 * A bet the phone paid out more than this long ago isn't news (owner call, Part 3 build): the first recompute after this
 * ships finds every pool decided before it as "new"; those old bets get no Bet Settled, Bad Beat or Called It.
 */
const OLD_SETTLE_MS = 60 * 60_000;
const fmt = (coins: number) => Math.round(coins).toLocaleString("en-US");
type Wallets = { profileId: string; book: Book; granted: number }[];

/** Every pool key this trip has claimed as decided (one read, paged). */
async function knownDecided(tripId: string): Promise<Set<string> | null> {
  const prefix = decidedPrefix(tripId), out = new Set<string>();
  for (let page = 0; page < 10; page++) {
    const { data, error } = await createSupabaseServiceRoleClient().from("push_reminders_sent").select("key")
      .like("key", `${prefix}%`).range(page * 1000, page * 1000 + 999);
    if (error) { console.error("predict decided read failed:", error.message); return null; }
    const rows = (data ?? []) as { key: string }[];
    for (const r of rows) out.add(r.key.slice(prefix.length));
    if (rows.length < 1000) break;
  }
  return out;
}

/** The outcome's highest price in the candles (max of open / close); a "No" pick reads its base pool too. */
function highOf(rows: CandleRow[], key: string, outcome: number): number | null {
  const own = rows.filter((r) => r.bet_key === key && r.outcome === outcome).flatMap((r) => [r.open, r.close]);
  if (own.length) return Math.max(...own);
  const no = splitNoKey(key);
  if (!no) return null;
  const base = rows.filter((r) => r.bet_key === no.base && r.outcome === no.option).flatMap((r) => [r.open, r.close]);
  if (!base.length) return null;
  return outcome === 0 ? Math.max(...base) : 1 - Math.min(...base); // Yes = the option's price, No = 1 − it
}

/**
 * Predict notifications, round 2, Part 3 (owner 2026-12-21): after the server works the odds out again (refreshPredictOdds,
 * new odds), any pool that is now decided and wasn't before is claimed once (`predict-decided:<trip>:<key>`), and every
 * open single on it gets its result by the phone's rule — #10 Bet Settled (one message per person), #11 Bad Beat, #19
 * Called It, #18 Hot Hand — then #13 Leaderboard Change (the Predict board on the old odds vs the new). Payouts are not
 * changed: the phone still pays out. Runs after the reply, never throws.
 */
export function pushPredictResults(input: {
  trip: SavedGolfTrip; oldPools: Pool[] | null; pools: Pool[]; flow: Record<string, number[]>; b: number;
  /** The trip's Head To Head market: its "today" / "day" pools keep their keys round after round (predictResults decidedId). */
  h2h?: { round: number; scoreRound?: number; day?: number } | null;
  /** Every round dated today is finished (predictResults daySettled): Biggest Winner of the Day goes out now, once. */
  daySettled?: boolean;
}): void {
  inBackground(async () => {
    const { trip, oldPools, pools, flow, b, h2h } = input;
    const tripId = trip.trip.id, now = Date.now();
    const poolMap = new Map(pools.map((p) => [p.key, p]));
    const members = predictMembers(trip).flatMap((m) => (m.profileId ? [{ profileId: m.profileId, displayName: m.displayName }] : []));
    const everyone = members.map((m) => m.profileId);
    const nameOf = (id: string) => members.find((m) => m.profileId === id)?.displayName;
    const pickOf = (key: string, outcome: number) => pickWords(key, outcome, labels(poolMap, key));
    const link = (key: string, outcome: number) => ({ Bet: encodeBetKey(key), Outcome: outcome });
    let wallets: Wallets | null | undefined;

    // Decided pools: claimed before the wallets are read, so two servers never both tell the same bet.
    const won = new Set<string>();
    if (pools.some((p) => p.done)) {
      const known = await knownDecided(tripId);
      const fresh = known ? newlyDecided(pools, known, (key) => decidedId(key, h2h)) : [];
      const claimed = await Promise.all(fresh.map((key) => claim(`${decidedPrefix(tripId)}${decidedId(key, h2h)}`)));
      fresh.forEach((key, i) => { if (claimed[i]) won.add(key); });
    }

    if (won.size) {
      wallets = await tripWallets(tripId);
      const isNews = (i: DecidedItem) => !i.position.settled || now - i.position.settled.at <= OLD_SETTLE_MS;
      const holders = (wallets ?? []).map((w) => ({ w, items: decidedFor(w.book, won, poolMap).filter(isNews) })).filter((h) => h.items.length);
      const lostKeys = holders.flatMap((h) => h.items.filter((i) => i.result === "lost").flatMap((i) => { const no = splitNoKey(i.position.key); return no ? [i.position.key, no.base] : [i.position.key]; }));
      const candles = lostKeys.length ? await recentCandles(tripId, lostKeys, now - DAY_WINDOW) : [];
      const allDone = new Set(pools.filter((p) => p.done).map((p) => p.key));

      for (const { w, items } of holders) {
        const profile = w.profileId, name = nameOf(profile);
        const atOf = (i: DecidedItem) => i.position.at ?? 0;
        // Bad Beat (#11): its own message, instead of Bet Settled.
        const bad = new Set<DecidedItem>();
        for (const i of items) {
          const high = i.result === "lost" ? highOf(candles, i.position.key, i.position.outcome) : null;
          if (!badBeat(i.result, high)) continue;
          bad.add(i);
          const { key, outcome } = i.position;
          if (await claim(`predict-badbeat:${tripId}:${profile}:${key}:${outcome}:${atOf(i)}`)) {
            await sendPredict({ trip, to: [profile], kind: "predictBadBeat", capped: false, values: { ...link(key, outcome), Pick: pickOf(key, outcome), High: pct(high!) } });
          }
        }
        // Bet Settled (#10): the rest in one message; the tap opens the newest bet.
        const rest = items.filter((i) => !bad.has(i)).sort((x, y) => atOf(y) - atOf(x));
        if (rest.length) {
          const newest = rest[0].position;
          if (await claim(`predict-settled:${tripId}:${profile}:${newest.key}:${atOf(rest[0])}`)) {
            const { title, body } = settledMessage(rest.map((i) => ({ pick: pickOf(i.position.key, i.position.outcome), result: i.result, profit: i.profit, paid: i.position.paid })));
            await sendPredict({ trip, to: [profile], kind: "predictSettled", capped: false, values: { ...link(newest.key, newest.outcome), Title: title, Body: body } });
          }
        }
        if (!name) continue;
        // Called It (#19): a 10%-or-less pick that won 300+, to everyone but the holder.
        for (const i of items) {
          if (!calledIt(i.price, i.result, i.profit)) continue;
          const { key, outcome } = i.position;
          if (await claim(`predict-calledit:${tripId}:${profile}:${key}:${atOf(i)}`)) {
            await sendPredict({ trip, to: everyone, except: [profile], kind: "predictCalledIt", values: { ...link(key, outcome), Player: name, Pick: pickOf(key, outcome), Chance: pct(i.price), Profit: fmt(i.profit) } });
          }
        }
        // Hot Hand (#18): every decided single of theirs, in the order they were paid (not yet paid = now); this
        // recompute's bets are the newest. Once per trip per level, to everyone but them.
        const freshItems = new Set(items.map((i) => i.position));
        const all = decidedFor(w.book, allDone, poolMap).map((i) => ({ result: i.result, at: i.position.settled?.at ?? now, mine: freshItems.has(i.position) }));
        const level = hotHandLevel(winStreak(all.filter((r) => !r.mine)), winStreak(all));
        if (level && await claim(`predict-hot:${tripId}:${profile}:${level}`)) {
          await sendPredict({ trip, to: everyone, except: [profile], kind: "predictHotHand", values: { Player: name, Count: level } });
        }
      }
    }

    // Biggest Winner of the Day (#12, owner 2026-12-24: when the day settles, not at 9 PM), after today's decided bets
    // were claimed above.
    // (Loaded here: the day winner reads the saved odds from predictOddsServer, which loads this file.)
    if (input.daySettled) await (await import("./predictDayWinnerServer.ts")).sendDayWinner(tripId, new Date(now));

    // Leaderboard Change (#13): the Predict board (as the leaderboard page works it out) on the old odds vs the new.
    if (!oldPools || !members.length) return;
    const oldMap = new Map(oldPools.map((p) => [p.key, p]));
    const moved = pools.some((p) => { const o = oldMap.get(p.key); return !o || o.done !== p.done || o.chances.some((c, i) => c !== p.chances[i]); });
    if (!moved) return;
    if (wallets === undefined) wallets = await tripWallets(tripId);
    if (!wallets) return;
    const books = new Map(wallets.map((w) => [w.profileId, w]));
    const board = (models: Map<string, Pool>) => [...members].sort((x, y) => x.displayName.localeCompare(y.displayName)).map((m) => {
      const w = books.get(m.profileId);
      return { id: m.profileId, pnl: w ? Math.round(walletPnl(w.book, models, flow, b, w.granted).pnl) : 0 };
    });
    const passed = passes(board(oldMap), board(poolMap));
    if (!passed.length) return;
    const day = await tripToday(tripId).catch(() => new Date(now).toISOString().slice(0, 10));
    for (const p of passed) {
      const by = nameOf(p.by);
      if (!by) continue;
      if (await claim(`predict-passed:${tripId}:${p.passed}:${day}:1`) || await claim(`predict-passed:${tripId}:${p.passed}:${day}:2`)) {
        await sendPredict({ trip, to: [p.passed], kind: "predictPassed", values: { Player: by, Rank: p.rank } });
      }
    }
  });
}
