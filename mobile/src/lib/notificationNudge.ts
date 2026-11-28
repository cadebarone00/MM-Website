/**
 * The full-screen "You're missing the action" prompt (owner request 2026-11-28, like Kalshi's): when phone notifications
 * aren't on, ask once, then again 7 days after "Not now" (or 7 days after they were turned off), never again after
 * "No thanks". Pure, unit-tested; the screen is components/NotificationNudge.tsx, the saved choice lives on this phone.
 */
import type { PushState } from "./push.ts";

export const NUDGE_KEY = "maroon-notification-nudge-v1";
export const NUDGE_AGAIN_DAYS = 7;
const DAY = 86_400_000;

/** What this phone remembers: when to ask next (ms), or never. Missing = never asked. */
export type NudgeMemory = { nextAt: number | null; never: boolean };

export function readNudge(text: string | null): NudgeMemory | null {
  if (!text) return null;
  try {
    const v = JSON.parse(text) as Partial<NudgeMemory>;
    return { nextAt: typeof v.nextAt === "number" ? v.nextAt : null, never: v.never === true };
  } catch { return null; }
}

/** Show it now? Only when notifications could be turned on and aren't, and the phone isn't waiting or told never. */
export function shouldNudge(state: PushState, memory: NudgeMemory | null, now: number): boolean {
  if (state !== "off" && state !== "denied") return false; // on, or this device can't get them
  if (!memory) return true; // never asked (existing users, or "Notifications" was off at sign-up)
  if (memory.never) return false;
  return memory.nextAt === null || now >= memory.nextAt;
}

/** After a choice: "later" = ask again in 7 days; "never" = stop; "on" = notifications on (ask again 7 days after they're turned off). */
export function afterChoice(choice: "later" | "never" | "on", now: number): NudgeMemory {
  if (choice === "never") return { nextAt: null, never: true };
  return { nextAt: now + NUDGE_AGAIN_DAYS * DAY, never: false };
}

/** Notifications were just turned off in Settings: ask again in 7 days (unless they said never). */
export const afterTurnedOff = (memory: NudgeMemory | null, now: number): NudgeMemory =>
  memory?.never ? memory : { nextAt: now + NUDGE_AGAIN_DAYS * DAY, never: false };
