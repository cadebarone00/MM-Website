import { useEffect } from "react";
import { AppState } from "react-native";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { MyLiveRound, StartPrompt } from "@/lib/notifications/myLiveRound";
import { apiJson } from "./api.ts";
import { endLiveActivities, listLiveActivities, liveActivityBuilt, liveActivitySupported, onIslandToken, startLiveActivity, updateLiveActivity, type IslandToken } from "./liveActivity.ts";
import { onLiveActivityNudge, showStartPrompt, simulatorOwnsIsland } from "./liveActivityNudge.ts";
import { CHECK_EVERY_MS, islandStep, type IslandShowing } from "./myLiveActivityRules.ts";

/**
 * Live Activity S3 (project_specs.md "Live Activity in Swift"): the player's real trip round on the lock screen and
 * Dynamic Island while the app is open. Asks the server when the app opens or comes back, every 30 seconds while it's
 * open, and right after a score save / submit (nudgeMyLiveActivity). With the app closed it stays as it was (S4 = push).
 * The island part does nothing in Expo Go, on Android, on older iPhones, or while the Golf tab simulator is using it.
 * Start round (spec "Start round"): the same answer says when my group's Start round screen is due (5 minutes before our
 * tee time, until we start); it opens once per round on any phone.
 * S4 (spec "Live Activity S4"): Apple's push addresses go to the server, so it keeps the island up to date (and pops it
 * up) with the app closed. A Live Activity the server started is adopted here, not started twice.
 */
let showing: IslandShowing = null;
/** App Settings → Live Activities switch (owner 2026-12-21): kept on this phone; off = none shown, server not told. */
const OFF_KEY = "balata.liveActivityOff";
let islandOff: boolean | null = null;
async function readOff(): Promise<boolean> {
  if (islandOff === null) islandOff = (await AsyncStorage.getItem(OFF_KEY).catch(() => null)) === "1";
  return islandOff;
}
export async function liveActivitiesOn(): Promise<boolean> { return !(await readOff()); }
export async function setLiveActivitiesOn(on: boolean): Promise<void> {
  islandOff = !on;
  await AsyncStorage.setItem(OFF_KEY, on ? "0" : "1").catch(() => undefined);
  if (on) { for (const t of heard.values()) void sendToken(t); void check(); return; }
  showing = null;
  await endLiveActivities().catch(() => undefined);
  await forgetIslandTokens();
}
let dismissed: string | null = null;
/** After the round the server pops up a fresh Live Activity by push; the app gives that push this long before starting one itself. */
const AFTER_ROUND_WAIT_MS = 5000;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const pushedFor = (found: MyLiveRound) => listLiveActivities().find((a) => `${a.tripId}:${a.round}` === found.key);
let busy = false;
let again = false;
const prompted = new Set<string>();

function prompt(due: StartPrompt | null): void {
  if (!due) return;
  const key = `${due.tripId}:${due.round}`;
  if (prompted.has(key)) return;
  prompted.add(key);
  if (!showStartPrompt(due.tripId)) router.push({ pathname: "/trips/[id]", params: { id: due.tripId, start: "1" } });
}

async function check(): Promise<void> {
  if (busy) { again = true; return; }
  busy = true;
  try {
    const reply = await apiJson<{ data: { activity: MyLiveRound | null; prompt: StartPrompt | null } | null }>("/api/app/live-activity");
    if (!reply.ok) return; // offline / server trouble: leave everything as it is
    prompt(reply.body.data?.prompt ?? null);
    if (await readOff()) { if (!simulatorOwnsIsland() && (showing || listLiveActivities().length)) { showing = null; await endLiveActivities(); } return; }
    if (!liveActivityBuilt || simulatorOwnsIsland() || !liveActivitySupported()) return;
    const found = reply.body.data?.activity ?? null;
    const step = islandStep(showing, found, dismissed);
    if (step === "end") { await endLiveActivities(); showing = null; }
    // Nothing to show, yet one is still up that this app didn't start (the server popped it up and never got its
    // address to end it): take it down.
    if (step === "nothing" && !found && listLiveActivities().length) await endLiveActivities();
    if (step === "start" && found) {
      // After the round (myLiveRound AFTER_ROUND): the server ends the round's Live Activity and pops up a fresh one.
      // Wait a moment for it, so the app doesn't start a second one beside it.
      if (found.activity.activityNumber && !pushedFor(found)) await wait(AFTER_ROUND_WAIT_MS);
      const pushed = pushedFor(found);
      if (pushed) {
        showing = { key: found.key, id: pushed.id }; // the server already put it up (S4): keep that one
        try { await updateLiveActivity(pushed.id, found.activity, found.nowLocal); } catch { showing = null; }
      } else {
        await endLiveActivities(); // one at a time (also clears one left from before the app was closed)
        showing = { key: found.key, id: await startLiveActivity(found.activity, found.nowLocal) };
      }
    }
    if (step === "update" && found && showing) {
      try { await updateLiveActivity(showing.id, found.activity, found.nowLocal); }
      catch { dismissed = showing.key; showing = null; } // swiped away on the lock screen
    }
  } catch (error) {
    console.warn("Live Activity:", error instanceof Error ? error.message : error);
  } finally {
    busy = false;
    if (again) { again = false; void check(); }
  }
}

/** S4: the push addresses this phone gave the server while signed in (forgotten at sign-out). */
const sentTokens = new Set<string>();
/** Every address heard this session, so turning Live Activities back on can send them again. */
const heard = new Map<string, IslandToken>();

async function sendToken(token: IslandToken): Promise<void> {
  if (!/^[0-9a-f]{16,400}$/.test(token.token)) return;
  heard.set(token.token, token);
  if (await readOff()) return;
  const body = token.kind === "start" ? { kind: "start", token: token.token, bundleId: token.bundleId }
    : token.tripId?.startsWith("play-lobby-") ? null // a scheduled Play round not started yet: nothing to update by push
    : token.tripId?.startsWith("play-") ? { kind: "update", token: token.token, bundleId: token.bundleId, playRoundId: token.tripId.slice(5) }
    : token.tripId ? { kind: "update", token: token.token, bundleId: token.bundleId, tripId: token.tripId, round: token.round } : null;
  if (!body) return;
  const reply = await apiJson("/api/app/live-activity/tokens", { method: "POST", body }).catch(() => null);
  if (reply?.ok) sentTokens.add(token.token);
}

/** Before signing out: the server stops sending this phone the old account's Live Activities. Never throws. */
export async function forgetIslandTokens(): Promise<void> {
  if (!sentTokens.size) return;
  await apiJson("/api/app/live-activity/tokens", { method: "DELETE", body: { tokens: [...sentTokens] } }).catch(() => undefined);
  sentTokens.clear();
}

/** Run once, at the top of the app, while someone is signed in and playing. */
export function useMyLiveActivity(playing: boolean): void {
  useEffect(() => {
    if (!playing) return;
    void check();
    const timer = setInterval(() => { if (AppState.currentState === "active") void check(); }, CHECK_EVERY_MS);
    const appState = AppState.addEventListener("change", (s) => { if (s === "active") void check(); });
    const nudge = onLiveActivityNudge(() => void check());
    const tokens = liveActivityBuilt && liveActivitySupported() ? onIslandToken((t) => void sendToken(t)) : () => undefined;
    return () => {
      clearInterval(timer); appState.remove(); nudge(); tokens();
      // Signed out: their round leaves the lock screen too.
      if (showing) { showing = null; void endLiveActivities(); }
    };
  }, [playing]);
}
