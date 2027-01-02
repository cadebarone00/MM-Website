import { Alert } from "react-native";
import * as Crypto from "expo-crypto";
import { countOneLessPlan, withCounts } from "@/lib/platform/countingOneLess";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import type { SetupBasis } from "@/lib/platform/savedTripSetup";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { withdrawalRound } from "@/lib/platform/roundMoments";
import { isCountingScores, type RoundCompSettings } from "@/lib/platform/roundCompetition";
import { tripSchedule } from "@/lib/platform/tripScheduleView";
import type { TripRoundScoring } from "@/lib/platform/tripScoring";
import { apiRaw } from "./api.ts";
import { showToast } from "~/components/Toast.tsx";

/**
 * Withdrawn (WD), Round Moments Step 5c (project_specs.md "Step 5 plan", owner 2026-12-16/17): the organizer's steps,
 * shared by the press-and-hold player menu and Trip Settings → Players → Remove.
 */

/** Today in the phone's calendar ("YYYY-MM-DD"); the trip page already treats round dates this way. */
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** The round a withdrawal belongs to and whether the player has a match in it right now (→ Forfeit / Nullify). */
export function withdrawInfo(trip: SavedGolfTrip, scoring: TripRoundScoring | null, profileId: string): { round: number; inMatch: boolean } {
  const me = scoring?.groups.flatMap((g) => g.players).find((p) => p.profileId === profileId) ?? null;
  return withdrawalRound({
    today: todayLocal(), rounds: trip.rounds.map((r) => ({ number: r.roundNumber, date: r.playDate })),
    todayRound: scoring ? { number: scoring.roundNumber, turnedOn: scoring.turnedOnAt !== null, inIt: !!me, submitted: !!me?.submittedAt } : null,
  });
}

/**
 * Has the competition begun? (Step 5c's remove prompt; Step 5d replaces this with the real competition lock.) A round
 * was played on an earlier day, or today's round is turned on.
 */
export function competitionBegun(trip: SavedGolfTrip, scoring: TripRoundScoring | null): boolean {
  const today = todayLocal();
  return trip.rounds.some((r) => !!r.playDate && r.playDate < today) || (!!scoring && scoring.turnedOnAt != null && scoring.turnedOnAt !== undefined);
}

/** Is this player withdrawn? */
export const isWithdrawn = (trip: SavedGolfTrip, profileId: string | null) => !!profileId && !!trip.withdrawals?.some((w) => w.profileId === profileId);

/**
 * Ask and save. `remove` = Trip Settings → Remove after the competition began: "Removing {Name} also withdraws them from
 * the competition." Otherwise the plain "Withdraw {Name}?". Then, if they're mid-match, Forfeit / Nullify.
 * `onDone(true)` after it saved.
 */
export function askWithdraw({ tripId, name, profileId, info, remove = false, onDone, counting }: {
  tripId: string; name: string; profileId: string; info: { round: number; inMatch: boolean }; remove?: boolean; onDone: (saved: boolean) => void;
  /** Counting Scores: the trip's settings, so a team left short is offered "count one less for both teams". */
  counting?: { trip: SavedGolfTrip; values: Record<string, unknown>; basis: SetupBasis };
}): void {
  const save = async (match: "forfeit" | "nullify" | null) => {
    const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/withdrawals`, { method: "POST",
      body: { profileId, round: info.round, match, ...(remove ? { remove: true } : {}) } });
    if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) {
      // The round being played (owner 2027-01-02): if a team is now short, the organizer must pick how it stays fair.
      // Then the rounds after it get "Count one less?", as before.
      const later = () => offerCountOneLess(tripId, profileId, info.inMatch ? info.round + 1 : info.round, counting!, () => onDone(true));
      if (counting && info.inMatch) shortRoundChoice(tripId, profileId, info.round, counting, later);
      else if (counting) later();
      else onDone(true);
      return;
    }
    showToast(`Couldn't save that. ${reply.status === 0 ? "Check your connection." : reply.body?.error || "Try again."}`);
    onDone(false);
  };
  const matchChoice = () => info.inMatch
    ? Alert.alert(`${name}'s Round ${info.round} match`, "Forfeit: the other side wins it.\nNullify: the match doesn't count.", [
      { text: "Forfeit", onPress: () => void save("forfeit") },
      { text: "Nullify", onPress: () => void save("nullify") },
      { text: "Cancel", style: "cancel", onPress: () => onDone(false) },
    ])
    : void save(null);
  // Owner 2027-01-02: say the teams are now uneven, so the organizer fixes the rounds still to play.
  const uneven = counting ? unevenNote(counting, profileId) : "";
  // A Counting Scores round being played: no Forfeit / Nullify (it has no head-to-head match). If it leaves a team short,
  // the organizer must pick how the round stays fair (shortRoundChoice).
  const countingNow = !!counting && info.inMatch && roundIsCounting(counting, info.round);
  const next = countingNow ? () => void save(null) : matchChoice;
  if (remove) {
    Alert.alert(`Remove ${name}?`, `Removing ${name} also withdraws them from the competition. They'll show as WD with the scores they've played, and lose access to the trip.${uneven}`, [
      { text: "No, keep them", style: "cancel", onPress: () => onDone(false) },
      { text: "Yes, remove", style: "destructive", onPress: next },
    ]);
  } else {
    Alert.alert(`Withdraw ${name}?`, `Everything they've played stays. They drop to the bottom of the board as WD. You can undo this.${uneven}`, [
      { text: "Cancel", style: "cancel", onPress: () => onDone(false) },
      { text: "Withdraw (WD)", style: "destructive", onPress: next },
    ]);
  }
}

/** Undo a WD pressed by accident. */
export async function undoWithdraw(tripId: string, profileId: string): Promise<boolean> {
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/withdrawals`, { method: "POST", body: { profileId, undo: true } });
  if (reply.status >= 200 && reply.status < 300 && reply.body?.ok) return true;
  showToast(`Couldn't undo it. ${reply.body?.error || "Try again."}`);
  return false;
}

/**
 * Counting Scores after a WD (owner 2026-12-16/17): a team now one short can't count as many scores as the remaining
 * rounds ask for, so "count one less for both teams" keeps the competition working. Asked once, right after the WD.
 */
function offerCountOneLess(tripId: string, profileId: string, fromRound: number, counting: { trip: SavedGolfTrip; values: Record<string, unknown>; basis: SetupBasis }, done: () => void) {
  // The places as they were (the removed player's row may have just lost its account): their id stays at their place.
  const places = memberPlaceIds(counting.trip.members);
  const withdrawn = [...(counting.trip.withdrawals ?? []).map((w) => w.profileId), profileId];
  const plan = countOneLessPlan(counting.values, counting.basis, places, withdrawn, fromRound);
  if (!plan.length) return done();
  const rounds = plan.map((c) => c.round);
  const list = rounds.length === 1 ? `Round ${rounds[0]}` : `Rounds ${rounds.slice(0, -1).join(", ")} and ${rounds.at(-1)}`;
  const to = Math.min(...plan.map((c) => c.to));
  Alert.alert("Count one less?", `A team now has ${to} players, but ${list} count${rounds.length === 1 ? "s" : ""} ${plan[0].from} scores. Make ${rounds.length === 1 ? "it" : "them"} count ${to} for both teams so the competition can finish?`, [
    { text: "Keep as is", style: "cancel", onPress: done },
    { text: `Count ${to}`, onPress: () => void (async () => {
      const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
      const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number }>(path);
      if (latest.status === 200 && latest.body?.values && Number.isInteger(latest.body.revision)) {
        const values = { ...latest.body.values, ...withCounts(latest.body.values, plan) };
        const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
        if (!(reply.status === 200 && reply.body?.ok)) showToast(`Couldn't change the count. ${reply.body?.error || "Change it in the round's settings."}`);
      } else showToast("Couldn't change the count. Change it in the round's settings.");
      done();
    })() },
  ]);
}

type Counting = { trip: SavedGolfTrip; values: Record<string, unknown>; basis: SetupBasis };

/** Is this round (by number) a Counting Scores round? */
function roundIsCounting(counting: Counting, round: number): boolean {
  const slot = tripSchedule(counting.values, counting.basis).slots.find((s) => s.number === round);
  const comp = slot ? (counting.values.compFormats as Record<string, RoundCompSettings> | undefined)?.[slot.key] : undefined;
  return !!comp && isCountingScores(comp);
}

/** " Teams are now 6 v 5. …" when this withdrawal leaves the two teams uneven; "" otherwise (or with no teams). */
export function unevenNote(counting: Counting, profileId: string): string {
  const teams = counting.values.submittedTeams;
  if (!Array.isArray(teams) || teams.length !== 2 || !teams.every((t) => Array.isArray(t))) return "";
  const places = memberPlaceIds(counting.trip.members);
  const out = new Set([...(counting.trip.withdrawals ?? []).map((w) => w.profileId), profileId]);
  const sizes = (teams as number[][]).map((team) => team.filter((place) => { const id = places[place]; return !!id && !out.has(id); }).length);
  if (sizes[0] === sizes[1]) return "";
  return `\n\nTeams are now ${Math.max(...sizes)} v ${Math.min(...sizes)}. In the rounds still to play, one player sits out or there is one fewer match. Check Match Selection for those rounds.`;
}

/** Saves a change on the latest Trip Settings. True = saved. */
async function saveSetup(tripId: string, build: (latest: Record<string, unknown>) => Record<string, unknown>): Promise<boolean> {
  const path = `/api/golf-trips/${encodeURIComponent(tripId)}/setup`;
  const latest = await apiRaw<{ values?: Record<string, unknown>; revision?: number }>(path);
  if (!(latest.status === 200 && latest.body?.values && Number.isInteger(latest.body.revision))) return false;
  const reply = await apiRaw<{ ok?: boolean; error?: string }>(path, { method: "PUT", body: { values: { ...latest.body.values, ...build(latest.body.values) }, revision: latest.body.revision, writeId: Crypto.randomUUID() } });
  if (!(reply.status === 200 && reply.body?.ok)) { showToast(reply.body?.error || "Couldn't save that. Try again."); return false; }
  return true;
}

/**
 * The round being played is Counting Scores and the withdrawal left a team short (owner 2027-01-02): it can't post the
 * scores the round counts, so the result can't be fair. The organizer must pick one (there is no "keep as is"):
 * count one less for both teams this round (the round goes on), restart the round, or don't count it.
 */
function shortRoundChoice(tripId: string, profileId: string, round: number, counting: Counting, done: () => void) {
  const places = memberPlaceIds(counting.trip.members);
  const withdrawn = [...(counting.trip.withdrawals ?? []).map((w) => w.profileId), profileId];
  const change = countOneLessPlan(counting.values, counting.basis, places, withdrawn, round).find((c) => c.round === round);
  if (!change) return done(); // both teams can still post what the round counts: it just goes on
  Alert.alert(`Round ${round}: a team is now short`, `A team now has ${change.to} players, but Round ${round} counts ${change.from} scores. Pick how the round stays fair:`, [
    { text: `Count ${change.to} for both teams`, onPress: () => void saveSetup(tripId, (latest) => withCounts(latest, [change])).then(done) },
    { text: `Restart Round ${round}`, style: "destructive", onPress: () => void (async () => {
      const reply = await apiRaw<{ ok?: boolean; error?: string }>(`/api/golf-trips/${encodeURIComponent(tripId)}/scoring/round-control`, { method: "POST", body: { roundNumber: round, action: "restart" } });
      if (!(reply.status >= 200 && reply.status < 300 && reply.body?.ok)) showToast(reply.body?.error || `Couldn't restart Round ${round}. Try again from its page in Trip Control.`);
      done();
    })() },
    { text: `Don't count Round ${round}`, onPress: () => void saveSetup(tripId, (latest) => ({ compRounds: { ...((latest.compRounds as Record<string, boolean> | undefined) ?? {}), [change.slotKey]: false } })).then(done) },
  ], { cancelable: false });
}
