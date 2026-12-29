import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { loadOddsSnapshot } from "@/lib/platform/predictOddsServer";
import { poolByKey, poolsFor, splitNoKey, type Pool } from "@/lib/platform/predictPools";
import { worseForMe } from "@/lib/platform/predictSelf";
import { betAbout, COPYCAT_PEOPLE, copycatOf, plannedBetPushes } from "@/lib/platform/predictBetPushes";
import { encodeBetKey } from "@/lib/platform/predictBetLink";
import { recentCandles, tripWallets, type BetLogEntry } from "@/lib/platform/predictBookServer";
import type { Book } from "@/lib/platform/predictBook";
import { cashOutsIn, heatingUp, HOUR, moveSince, pct, pileOn, PILE_MS } from "@/lib/platform/predictMomentum";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";
import { tripToday } from "@/lib/platform/tripScoringServer";
import { underCap } from "./predictCap.ts";

/**
 * Predict on the server (owner 2026-12-08): refuse a bet on yourself to do worse, and after a bet the notifications it
 * sends (whale / challenge; round 2, 2026-12-21: Big Pick, Bold Pick, Underdog, Copycat, Bets Against You; Tail retired;
 * lib/platform/predictBetPushes.ts). The bet's outcome names come from the trip's odds
 * snapshot (the line and Head To Head bets also carry the names in their keys).
 */
async function tripPools(tripId: string): Promise<Map<string, Pool> | null> {
  const snapshot = await loadOddsSnapshot(tripId).catch(() => null);
  return snapshot ? new Map(snapshot.markets.flatMap(poolsFor).map((p) => [p.key, p])) : null;
}
export const labels = (pools: Map<string, Pool> | null, key: string) => {
  const no = splitNoKey(key);
  return { outcomes: pools ? poolByKey(pools, key)?.outcomes : undefined, baseOutcomes: no && pools ? pools.get(no.base)?.outcomes : undefined };
};

/** True when any pick is the bettor's worse side (the server refuses the bet). */
export async function selfBetRefused(tripId: string, me: string | null, picks: { key: string; outcome: number }[]): Promise<boolean> {
  if (!me || !picks.length) return false;
  const pools = await tripPools(tripId);
  return picks.some((p) => { const l = labels(pools, p.key); return worseForMe(p.key, p.outcome, me, l.outcomes, l.baseOutcomes); });
}

/** True only for the first caller (push_reminders_sent): a challenge once per pair per day, a copycat once, cap places. */
export async function claim(key: string): Promise<boolean> {
  const { error } = await createSupabaseServiceRoleClient().from("push_reminders_sent").insert({ key: key.slice(0, 200) });
  return !error;
}

/** The pick in words with the player's name ("Pete to shoot under 75.5", "Ace to beat Bo"), else the outcome's label. */
export function pickWords(key: string, outcome: number, l: { outcomes?: string[]; baseOutcomes?: string[] }): string {
  const about = betAbout(key, outcome, l.outcomes, l.baseOutcomes);
  if (about) return `${about.player} ${about.pick.replace(/^on you /, "")}`;
  const parts = key.split(":");
  if (parts[0].startsWith("headToHead") && parts.length >= 5 && parts[4].startsWith("win")) {
    const no = key.match(/\|no:(\d+)$/), side = no ? Number(no[1]) : outcome, not = no && outcome === 1 ? "not " : "";
    return side === 1 ? `${parts[2]} and ${parts[3]} ${not}to tie` : `${parts[side === 0 ? 2 : 3]} ${not}to beat ${parts[side === 0 ? 3 : 2]}`;
  }
  if (parts[0].startsWith("headToHead") && parts.length >= 5) return outcome === 0 ? `${parts[2]} to beat ${parts[3]}` : `${parts[3]} to beat ${parts[2]}`;
  return l.outcomes?.[outcome] ?? "a pick";
}

const fmt = (coins: number) => Math.round(coins).toLocaleString("en-US");
/** One pool's bets from the trip's wallets, newest first (same as tripBetLog, without a second wallet read). */
function betLogOf(wallets: { profileId: string; book: Book }[], key: string): BetLogEntry[] {
  return wallets.flatMap((w) => w.book.positions.filter((p) => p.key === key && !p.legs && typeof p.at === "number")
    .map((p) => ({ profileId: w.profileId, key: p.key, outcome: p.outcome, coins: Math.round(p.paid), at: p.at! }))).sort((a, b) => b.at - a.at);
}

type NotificationKind = Parameters<typeof sendPush>[0]["kind"];
/** A trip's members who can get Predict notifications: a profile, and accepted or the organizer. */
export const predictMembers = (trip: SavedGolfTrip) => trip.members.filter((m) => m.profileId && (m.invitationStatus === "accepted" || m.role === "organizer"));
/**
 * One Predict notification (round 2, Part 2 shares it): to trip members only, never to `except`, through the 3-an-hour
 * cap (predictCap.ts). The trip's id and name go in the values; grouped by trip. `capped: false` (Bet Settled, Bad Beat:
 * the spec leaves them out of the cap) skips the cap.
 */
export async function sendPredict(input: { trip: SavedGolfTrip; to: (string | null)[]; kind: NotificationKind; values: Record<string, string | number>; except?: string[]; capped?: boolean }): Promise<void> {
  const { trip, to, kind, values, except = [], capped = true } = input;
  const tripId = trip.trip.id, skip = new Set(except), members = new Set(predictMembers(trip).map((m) => m.profileId));
  const allowed = [...new Set(to.filter((id): id is string => !!id && members.has(id) && !skip.has(id)))];
  const people = capped ? await underCap(allowed, claim) : allowed;
  if (people.length) await sendPush({ to: people, kind, values: { "Trip ID": tripId, Trip: trip.trip.name, ...values }, groupId: tripId });
}

/**
 * After a single bet (not a parlay): its notifications, after the reply. Never to the bettor. `price` = the price bought
 * at, `payout` = coins it would pay, `coinsBefore` = the bettor's free coins right before it (round 2, owner 2026-12-21).
 * Every send goes through the 3-an-hour cap (predictCap.ts); Bets Against You waits in a 15-minute window and the
 * reminders timer sends it (predictAgainstServer.ts).
 */
export function pushPredictBet(input: {
  trip: SavedGolfTrip; bettorId: string; key: string; outcome: number; spend: number; price: number; payout: number; coinsBefore: number;
  /** The pool's model chances the phone sent (null = can't price a sale: no Cash Out). */
  chances: number[] | null;
}) {
  inBackground(async () => {
    const { trip, bettorId, key, outcome, spend, price, payout, coinsBefore } = input;
    const tripId = trip.trip.id;
    const members = predictMembers(trip);
    const bettor = members.find((m) => m.profileId === bettorId)?.displayName;
    if (!bettor) return;
    const idOf = (name: string) => members.find((m) => m.displayName === name)?.profileId ?? null;
    const l = labels(await tripPools(tripId), key);
    const plan = plannedBetPushes({ key, outcome, spend, bettor, ...l, price, payout, coinsBefore });
    const pick = pickWords(key, outcome, l);
    const base = { "Trip ID": tripId, Trip: trip.trip.name, Bet: encodeBetKey(key), Outcome: outcome, Coins: Math.round(spend).toLocaleString("en-US"), Player: bettor };
    const send = (to: (string | null)[], kind: NotificationKind, values: Record<string, string | number>) =>
      sendPredict({ trip, to, kind, values: { ...base, ...values }, except: [bettorId] });
    const everyoneBut = (skip: string[]) => { const out = new Set([bettor, ...skip]); return members.filter((m) => !out.has(m.displayName)).map((m) => m.profileId); };
    if (plan.whale) await send([idOf(plan.whale.to)], "predictWhale", { Pick: plan.whale.pick });
    if (plan.challenge) {
      const to = idOf(plan.challenge.to);
      const once = `predict-challenge:${tripId}:${plan.challenge.scope}:${[...plan.challenge.pair].sort().join("|")}:${await tripToday(tripId).catch(() => new Date().toISOString().slice(0, 10))}`;
      if (to && to !== bettorId && await claim(once)) await send([to], "predictChallenge", { Line: plan.challenge.line });
    }
    // The tap opens that bet on the same side (Join Pick).
    if (plan.boldPick) await send(everyoneBut(plan.boldPick.skip), "predictBoldPick", { Payout: Math.round(plan.boldPick.payout).toLocaleString("en-US"), Pick: pick });
    if (plan.bigPick) await send(everyoneBut(plan.bigPick.skip), "predictBigPick", { Pick: pick });
    if (plan.underdog) await send([idOf(plan.underdog.to)], "predictUnderdog", { Chance: `${Math.round(price * 100)}%`, Pick: plan.underdog.pick });
    if (plan.against) {
      const to = idOf(plan.against.to);
      if (to && to !== bettorId) {
        const { error } = await createSupabaseServiceRoleClient().rpc("add_predict_against_pick", {
          p_trip: tripId, p_profile: to, p_trip_name: trip.trip.name, p_pick: { bettor, words: plan.against.words, coins: Math.round(spend), at: Date.now(), bet: encodeBetKey(key), outcome },
        });
        // Before supabase/golf_trip_predict_against_windows.sql is run the function isn't there: nothing is sent.
        if (error && !["PGRST202", "42883", "42P01", "PGRST205"].includes(error.code ?? "")) console.error("predict against window failed:", error.message);
      }
    }
    // The trip's wallets, read once (Part 2): Copycat's, Heating Up's and Pile-On's bet log, and Cash Out's holders.
    const wallets = await tripWallets(tripId);
    const log = wallets ? betLogOf(wallets, key) : null;
    // "Once a day" = the trip's own day (owner 2026-12-21), not UTC: an evening round in the US is still the same day.
    const now = Date.now(), day = await tripToday(tripId).catch(() => new Date(now).toISOString().slice(0, 10));
    const side = (log ?? []).filter((b) => b.outcome === outcome);
    // Copycat: the first on this side hears once 3 others followed within the hour.
    const first = log ? copycatOf(side, now) : null;
    if (first && first.profileId !== bettorId && await claim(`predict-copycat:${tripId}:${key}:${outcome}:${first.at}`)) {
      await send([first.profileId], "predictCopycat", { Count: COPYCAT_PEOPLE, Pick: pick });
    }
    // Heating Up (#1): this side up 15+ points this hour with 3+ people on it this hour.
    const bettorsLastHour = new Set(side.filter((b) => now - b.at <= HOUR).map((b) => b.profileId)).size;
    if (bettorsLastHour >= 3) {
      const move = moveSince(await recentCandles(tripId, [key], now - HOUR), key, outcome, now - HOUR);
      if (move && heatingUp(move, bettorsLastHour) && await claim(`predict-heat:${tripId}:${key}:${outcome}:${day}`)) {
        await send(members.map((m) => m.profileId), "predictHeatingUp", { Pick: pick, From: pct(move.from), To: pct(move.to) });
      }
    }
    // Crowd Pile-On (#2): 5+ bets on this side from 3+ people in 20 minutes, to everyone but them.
    const piled = pileOn(side, now);
    if (piled && await claim(`predict-pile:${tripId}:${key}:${outcome}:${day}`)) {
      const count = side.filter((b) => b.at <= now && now - b.at <= PILE_MS).length;
      await sendPredict({ trip, to: members.map((m) => m.profileId), kind: "predictPileOn", values: { ...base, Count: count, Pick: pick }, except: piled });
    }
    // Cash Out Window (#9): everyone else's open bets on this pool, priced as they'd sell right now.
    if (input.chances && wallets) {
      for (const w of wallets) {
        if (w.profileId === bettorId) continue;
        for (const p of cashOutsIn(w.book, key, input.chances, now)) {
          if (await claim(`predict-cashout:${tripId}:${w.profileId}:${key}:${p.outcome}:${p.at}`)) {
            await send([w.profileId], "predictCashOut", { Outcome: p.outcome, Pick: pickWords(key, p.outcome, l), Profit: fmt(p.value - p.paid), Value: fmt(p.value) });
          }
        }
      }
    }
  });
}
