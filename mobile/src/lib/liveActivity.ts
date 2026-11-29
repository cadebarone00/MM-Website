import { requireOptionalNativeModule, type EventSubscription } from "expo";
import { Platform } from "react-native";
import { liveActivityAttributes, liveActivityState } from "@/lib/notifications/liveActivityState";
import type { LiveRoundActivity } from "@/lib/notifications/types";

/**
 * The phone's REAL Live Activity (lock screen + Dynamic Island), through the Swift bridge in
 * mobile/modules/live-activity (spec "Live Activity in Swift"). Missing in Expo Go, on Android and in the website build:
 * then `available` is false and every call does nothing.
 */
type Native = {
  isSupported(): boolean;
  start(attributes: string, state: string): Promise<string>;
  update(id: string, state: string): Promise<void>;
  endAll(): Promise<void>;
  list(): { id: string; tripId: string; round: number }[];
  addListener(event: "onToken", listener: (token: IslandToken) => void): EventSubscription;
};

/**
 * S4: a push address Apple handed out. `start` = this phone's (the server can pop one up with the app closed);
 * `update` = one running Live Activity's (id, trip and round say which).
 */
export type IslandToken = { kind: "start" | "update"; token: string; bundleId: string; id?: string; tripId?: string; round?: number };
const native = Platform.OS === "ios" ? requireOptionalNativeModule<Native>("LiveActivity") : null;

/** The bridge is in this build (a Mac / EAS build, not Expo Go). */
export const liveActivityBuilt = native !== null;

/** This iPhone can show one now: the bridge is built in, iOS 17.2+, and Live Activities are on in Settings. */
export function liveActivitySupported(): boolean {
  try { return native?.isSupported() ?? false; } catch { return false; }
}

/** Starts the round's Live Activity; the id to update it with. */
export async function startLiveActivity(activity: LiveRoundActivity, nowLocal: string): Promise<string> {
  if (!native) throw new Error("Live Activities aren't in this build of the app.");
  return native.start(JSON.stringify(liveActivityAttributes(activity)), JSON.stringify(liveActivityState(activity, nowLocal)));
}

export async function updateLiveActivity(id: string, activity: LiveRoundActivity, nowLocal: string): Promise<void> {
  await native?.update(id, JSON.stringify(liveActivityState(activity, nowLocal)));
}

export async function endLiveActivities(): Promise<void> {
  await native?.endAll();
}

/** The Live Activities showing now, including ones the server started by push (S4). */
export function listLiveActivities(): { id: string; tripId: string; round: number }[] {
  try { return native?.list() ?? []; } catch { return []; }
}

/** S4: every push address Apple hands out from now on (and the current ones right away). Returns "stop listening". */
export function onIslandToken(listener: (token: IslandToken) => void): () => void {
  const sub = native?.addListener("onToken", listener);
  return () => sub?.remove();
}
