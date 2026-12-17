import type { MyLiveRound } from "@/lib/notifications/myLiveRound";

/**
 * Live Activity S3: what the phone does with the server's answer (GET /api/app/live-activity).
 * - `showing`: the Live Activity this app started (its round key + Apple's id), or null.
 * - `dismissed`: a round the player swiped away on the lock screen; it isn't started again.
 */
export type IslandShowing = { key: string; id: string } | null;
export type IslandStep = "start" | "update" | "end" | "nothing";

export function islandStep(showing: IslandShowing, found: MyLiveRound | null, dismissed: string | null): IslandStep {
  if (!found) return showing ? "end" : "nothing";
  if (showing?.key === found.key) return "update";
  return found.key === dismissed ? (showing ? "end" : "nothing") : "start";
}

/** Check again this often while the app is open. */
export const CHECK_EVERY_MS = 60_000; // docs/architecture/scaling.md (the island itself updates by Apple push)
