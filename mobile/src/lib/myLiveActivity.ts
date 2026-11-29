import { useEffect } from "react";
import { AppState } from "react-native";
import { router } from "expo-router";
import type { MyLiveRound, StartPrompt } from "@/lib/notifications/myLiveRound";
import { apiJson } from "./api.ts";
import { endLiveActivities, liveActivityBuilt, liveActivitySupported, startLiveActivity, updateLiveActivity } from "./liveActivity.ts";
import { onLiveActivityNudge, showStartPrompt, simulatorOwnsIsland } from "./liveActivityNudge.ts";
import { CHECK_EVERY_MS, islandStep, type IslandShowing } from "./myLiveActivityRules.ts";

/**
 * Live Activity S3 (project_specs.md "Live Activity in Swift"): the player's real trip round on the lock screen and
 * Dynamic Island while the app is open. Asks the server when the app opens or comes back, every 30 seconds while it's
 * open, and right after a score save / submit (nudgeMyLiveActivity). With the app closed it stays as it was (S4 = push).
 * The island part does nothing in Expo Go, on Android, on older iPhones, or while the Golf tab simulator is using it.
 * Start round (spec "Start round"): the same answer says when my group's Start round screen is due (5 minutes before our
 * tee time, until we start); it opens once per round on any phone.
 */
let showing: IslandShowing = null;
let dismissed: string | null = null;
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
    if (!liveActivityBuilt || simulatorOwnsIsland() || !liveActivitySupported()) return;
    const found = reply.body.data?.activity ?? null;
    const step = islandStep(showing, found, dismissed);
    if (step === "end") { await endLiveActivities(); showing = null; }
    if (step === "start" && found) {
      await endLiveActivities(); // one at a time (also clears one left from before the app was closed)
      showing = { key: found.key, id: await startLiveActivity(found.activity, found.nowLocal) };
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

/** Run once, at the top of the app, while someone is signed in and playing. */
export function useMyLiveActivity(playing: boolean): void {
  useEffect(() => {
    if (!playing) return;
    void check();
    const timer = setInterval(() => { if (AppState.currentState === "active") void check(); }, CHECK_EVERY_MS);
    const appState = AppState.addEventListener("change", (s) => { if (s === "active") void check(); });
    const nudge = onLiveActivityNudge(() => void check());
    return () => {
      clearInterval(timer); appState.remove(); nudge();
      // Signed out: their round leaves the lock screen too.
      if (showing) { showing = null; void endLiveActivities(); }
    };
  }, [playing]);
}
