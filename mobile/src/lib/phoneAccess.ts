/**
 * App Settings → This Phone (owner 2026-12-21): one row per kind of access. What the row says and what a tap does,
 * from the phone's answer. Pure (tested); the screen reads the phone.
 */
export type AccessAnswer = { status: "granted" | "denied" | "undetermined"; canAskAgain: boolean; limited?: boolean };
export type AccessRow = { detail: string; tap: "ask" | "settings" };

export function accessRow(answer: AccessAnswer | null): AccessRow | null {
  if (!answer) return null;
  if (answer.status === "granted") return { detail: answer.limited ? "Some" : "On", tap: "settings" };
  if (answer.status === "undetermined" || answer.canAskAgain) return { detail: "Off", tap: "ask" };
  return { detail: "Off", tap: "settings" };
}

/** Live Activities: Apple has no prompt for them, only iPhone Settings. Not in this build (Expo Go) = can't be shown. */
export function liveActivityRow(built: boolean, on: boolean): AccessRow | null {
  return built ? { detail: on ? "On" : "Off", tap: "settings" } : null;
}
