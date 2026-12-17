import type { LiveRoundKind } from "./liveRounds.ts";
import { TRIP_SIGNALS, tripChannel } from "./tripLive.ts";

/**
 * "Look again" signals (docs/architecture/scaling.md, owner 2026-12-16: phones get told instead of asking on a timer).
 * The server sends a tiny signal on a Supabase Realtime channel after a save; open phones listening on it re-download
 * through the normal logged-in /api route. Signals never carry data, so a guessed channel name reveals nothing.
 */

/** A live screen's slow safety check while signals work (a missed signal is caught within a minute). */
export const LIVE_SAFETY_MS = 60_000;

/** Everyone in one Play round (players + the host): "round" = a score, setup, player or end changed. */
export const playRoundChannel = (roundId: string) => `play-round:${roundId}`;
/** Reactions + comments on one golfer's live round: "talk" = someone reacted, commented or deleted. */
export const liveTalkChannel = (profileId: string) => `live-talk:${profileId}`;

/** Every signal name a phone listens for. A channel listens for all of them (it's opened once, before anyone knows which). */
/** "dm" = a message arrived (or a chat changed) on someone's own inbox channel (its secret name comes from the server). */
export const SIGNAL_EVENTS = [...TRIP_SIGNALS, "talk", "dm"] as const;
export type SignalEvent = (typeof SIGNAL_EVENTS)[number];

export type SignalTarget = { channel: string; event: SignalEvent };

/** Where a live round's changes are announced, or null for kinds that don't send signals yet (tourneys, leagues). */
export function liveRoundSignal(round: { kind: LiveRoundKind; sourceId: string }): SignalTarget | null {
  const id = round.sourceId.split(":")[0];
  if (!id) return null;
  if (round.kind === "play") return { channel: playRoundChannel(id), event: "round" };
  if (round.kind === "trip") return { channel: tripChannel(id), event: "round" };
  return null;
}

/** Where a Trip / Tourney / League's live view changes are announced, or null when it doesn't send signals yet. */
export function liveEventSignal(event: { kind: LiveRoundKind; id: string }): SignalTarget | null {
  return event.kind === "trip" && event.id ? { channel: tripChannel(event.id), event: "round" } : null;
}

/** How often a screen checks on its own: slow when a working signal covers it, else the old live speed. */
export function checkEveryMs(signalled: boolean, liveMs: number): number {
  return signalled ? LIVE_SAFETY_MS : liveMs;
}
