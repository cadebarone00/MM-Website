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
/** One tourney (code tournament): "tourney" = a score, a round, the tee sheet, the cut or a setting changed. */
export const tourneyChannel = (id: string) => `tourney:${id}`;
/** One league: "league" = a score or the league changed. */
export const leagueChannel = (id: string) => `league:${id}`;
/** Reactions + comments on one golfer's live round: "talk" = someone reacted, commented or deleted. */
export const liveTalkChannel = (profileId: string) => `live-talk:${profileId}`;

/** Every signal name a phone listens for. A channel listens for all of them (it's opened once, before anyone knows which). */
/**
 * On someone's own secret channel (its name comes from the server): "dm" = a message arrived or a chat changed;
 * "invites" = a Play round / round lobby invite or a lobby they're in changed. "tourney" / "league" = scores or setup
 * changed on that tourney's / league's channel.
 */
export const SIGNAL_EVENTS = [...TRIP_SIGNALS, "talk", "dm", "invites", "tourney", "league"] as const;
export type SignalEvent = (typeof SIGNAL_EVENTS)[number];

export type SignalTarget = { channel: string; event: SignalEvent };

/** Where a live round's changes are announced (sourceId = "<event id>" or "<event id>:<round>"). */
export function liveRoundSignal(round: { kind: LiveRoundKind; sourceId: string }): SignalTarget | null {
  const id = round.sourceId.split(":")[0];
  if (!id) return null;
  if (round.kind === "play") return { channel: playRoundChannel(id), event: "round" };
  return liveEventSignal({ kind: round.kind, id });
}

/** Where a Trip / Tourney / League's live view changes are announced. */
export function liveEventSignal(event: { kind: LiveRoundKind; id: string }): SignalTarget | null {
  if (!event.id) return null;
  if (event.kind === "trip") return { channel: tripChannel(event.id), event: "round" };
  if (event.kind === "tourney") return { channel: tourneyChannel(event.id), event: "tourney" };
  if (event.kind === "league") return { channel: leagueChannel(event.id), event: "league" };
  return null;
}

/** How often a screen checks on its own: slow when a working signal covers it, else the old live speed. */
export function checkEveryMs(signalled: boolean, liveMs: number): number {
  return signalled ? LIVE_SAFETY_MS : liveMs;
}
