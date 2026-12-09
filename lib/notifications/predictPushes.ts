import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { loadOddsSnapshot } from "@/lib/platform/predictOddsServer";
import { poolByKey, poolsFor, splitNoKey, type Pool } from "@/lib/platform/predictPools";
import { worseForMe } from "@/lib/platform/predictSelf";
import { plannedBetPushes } from "@/lib/platform/predictBetPushes";
import { encodeBetKey } from "@/lib/platform/predictBetLink";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";

/**
 * Predict on the server (owner 2026-12-08): refuse a bet on yourself to do worse, and after a bet the notifications it
 * sends (whale / challenge / tail; lib/platform/predictBetPushes.ts). The bet's outcome names come from the trip's odds
 * snapshot (the line and Head To Head bets also carry the names in their keys).
 */
async function tripPools(tripId: string): Promise<Map<string, Pool> | null> {
  const snapshot = await loadOddsSnapshot(tripId).catch(() => null);
  return snapshot ? new Map(snapshot.markets.flatMap(poolsFor).map((p) => [p.key, p])) : null;
}
const labels = (pools: Map<string, Pool> | null, key: string) => {
  const no = splitNoKey(key);
  return { outcomes: pools ? poolByKey(pools, key)?.outcomes : undefined, baseOutcomes: no && pools ? pools.get(no.base)?.outcomes : undefined };
};

/** True when any pick is the bettor's worse side (the server refuses the bet). */
export async function selfBetRefused(tripId: string, me: string | null, picks: { key: string; outcome: number }[]): Promise<boolean> {
  if (!me || !picks.length) return false;
  const pools = await tripPools(tripId);
  return picks.some((p) => { const l = labels(pools, p.key); return worseForMe(p.key, p.outcome, me, l.outcomes, l.baseOutcomes); });
}

/** A challenge is sent once per pair, per round / trip, per day. */
async function claim(key: string): Promise<boolean> {
  const { error } = await createSupabaseServiceRoleClient().from("push_reminders_sent").insert({ key: key.slice(0, 200) });
  return !error;
}

/** After a single bet (not a parlay): its notifications, after the reply. Never to the bettor. */
export function pushPredictBet(input: { trip: SavedGolfTrip; bettorId: string; key: string; outcome: number; spend: number }) {
  inBackground(async () => {
    const { trip, bettorId, key, outcome, spend } = input;
    const members = trip.members.filter((m) => m.profileId && (m.invitationStatus === "accepted" || m.role === "organizer"));
    const bettor = members.find((m) => m.profileId === bettorId)?.displayName;
    if (!bettor) return;
    const idOf = (name: string) => members.find((m) => m.displayName === name)?.profileId ?? null;
    const plan = plannedBetPushes({ key, outcome, spend, bettor, ...labels(await tripPools(trip.trip.id), key) });
    const base = { "Trip ID": trip.trip.id, Trip: trip.trip.name, Bet: encodeBetKey(key), Outcome: outcome, Coins: Math.round(spend).toLocaleString("en-US"), Player: bettor };
    if (plan.whale) {
      const to = idOf(plan.whale.to);
      if (to && to !== bettorId) await sendPush({ to: [to], kind: "predictWhale", values: { ...base, Pick: plan.whale.pick }, groupId: trip.trip.id });
    }
    if (plan.challenge) {
      const to = idOf(plan.challenge.to);
      const once = `predict-challenge:${trip.trip.id}:${plan.challenge.scope}:${[...plan.challenge.pair].sort().join("|")}:${new Date().toISOString().slice(0, 10)}`;
      if (to && to !== bettorId && await claim(once)) await sendPush({ to: [to], kind: "predictChallenge", values: { ...base, Line: plan.challenge.line }, groupId: trip.trip.id });
    }
    if (plan.tail) {
      const skip = new Set([bettor, ...plan.tail.pair]);
      const to = members.filter((m) => !skip.has(m.displayName)).map((m) => m.profileId as string);
      // The tap opens the same side, ready to tail.
      if (to.length) await sendPush({ to, kind: "predictTail", values: { ...base, Against: plan.tail.against }, groupId: trip.trip.id });
    }
  });
}
