import type { BundleId, IslandEvent } from "./apnsLiveActivity.ts";
import { liveActivityAttributes, liveActivityState, type LiveActivityState } from "./liveActivityState.ts";
import { overMinutes, type MyLiveRound } from "./myLiveRound.ts";

/**
 * Live Activity S4 (project_specs.md "Live Activity S4"): for one trip, what each phone's Live Activity should get now,
 * from what each player's island should show (myLiveRound, the same rule as the app) and the push addresses we have.
 * Pure and tested; lib/notifications/islandPushServer.ts loads the data and sends.
 * - A running one (update token): changed picture → update; a different round or nothing to show → end now. The same
 *   picture is never sent twice (`lastState`); an ended one gets nothing more.
 * - After the round (owner 2026-12-31): when my group submits, the round's own Live Activity no longer matches (the
 *   result has its own number, myLiveRound AFTER_ROUND), so it ends now and a FRESH one pops up with the result. That
 *   one stays live (island, lock screen, car) and ends when its time is up (60 min; the trip's last round 2 hours).
 *   A round past 31 has no fresh one: it ends the old way and stays on the lock screen only.
 * - Pop-up (start token): the player has something to show and no Live Activity with that number yet, ever (one that
 *   was swiped away isn't popped up again). Each pop-up is claimed once by its `key`.
 */
export type IslandTokenRow = {
  token: string; profileId: string; kind: "start" | "update"; bundleId: BundleId;
  tripId: string | null; round: number | null; lastState: string | null; ended: boolean;
};
export type PlannedSend = { token: string; bundleId: BundleId; message: IslandEvent; bigMoment: boolean };
export type PlannedStart = { key: string; profileId: string; sends: PlannedSend[] };
export type IslandPlan = {
  sends: PlannedSend[];
  /** What to remember per update token after sending. */
  saves: { token: string; lastState: string | null; ended: boolean }[];
  /** Pop-ups, each sent only if its key is claimed first. */
  starts: PlannedStart[];
};

const stepOf = (state: string | null) => { try { return state ? (JSON.parse(state) as LiveActivityState).step : null; } catch { return null; } };

export function planIslandPushes(input: { tripId: string; tokens: IslandTokenRow[]; players: Map<string, MyLiveRound | null>; now: Date }): IslandPlan {
  const { tripId, now } = input;
  const plan: IslandPlan = { sends: [], saves: [], starts: [] };
  const updates = input.tokens.filter((t) => t.kind === "update" && t.tripId === tripId);

  for (const row of updates) {
    if (row.ended) continue;
    const mine = input.players.get(row.profileId) ?? null;
    if (!mine || mine.key !== `${tripId}:${row.round}`) {
      // Nothing for this round any more: end it now (Apple wants the last picture with the end).
      if (row.lastState) plan.sends.push({ token: row.token, bundleId: row.bundleId, bigMoment: true, message: { event: "end", state: JSON.parse(row.lastState), dismissAt: now } });
      plan.saves.push({ token: row.token, lastState: row.lastState, ended: true });
      continue;
    }
    const state = liveActivityState(mine.activity, mine.nowLocal);
    const text = JSON.stringify(state);
    if ((state.step === "over" || state.step === "final") && !mine.activity.activityNumber) {
      plan.sends.push({ token: row.token, bundleId: row.bundleId, bigMoment: true, message: { event: "end", state, dismissAt: new Date(now.getTime() + overMinutes(state.step) * 60_000) } });
      plan.saves.push({ token: row.token, lastState: text, ended: true });
    } else if (text !== row.lastState) {
      plan.sends.push({ token: row.token, bundleId: row.bundleId, bigMoment: stepOf(row.lastState) !== state.step, message: { event: "update", state } });
      plan.saves.push({ token: row.token, lastState: text, ended: false });
    }
  }

  const starters = new Map<string, IslandTokenRow[]>();
  for (const row of input.tokens) if (row.kind === "start") starters.set(row.profileId, [...(starters.get(row.profileId) ?? []), row]);
  for (const [profileId, rows] of starters) {
    const mine = input.players.get(profileId) ?? null;
    if (!mine) continue;
    const done = mine.activity.state === "over" || mine.activity.state === "final";
    if (done && !mine.activity.activityNumber) continue; // a round past 31: no fresh one after the round
    const round = mine.activity.round, number = mine.activity.activityNumber ?? round;
    if (updates.some((u) => u.profileId === profileId && u.round === number)) continue; // already has one (or had, then swiped it)
    const state = liveActivityState(mine.activity, mine.nowLocal);
    const alert = { title: mine.activity.groupName, body: done ? `Round ${round} is final` : mine.activity.state === "live" ? `Round ${round} has started` : `Round ${round} starts soon` };
    plan.starts.push({
      key: `island-start:${tripId}:${number}:${profileId}`, profileId,
      sends: rows.map((row) => ({ token: row.token, bundleId: row.bundleId, bigMoment: true, message: { event: "start", state, attributes: liveActivityAttributes(mine.activity), alert } })),
    });
  }
  return plan;
}
