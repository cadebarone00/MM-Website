import type { LiveRound } from "./liveRounds.ts";

/**
 * Who may watch a player's live round (docs/superpowers/specs/2026-12-06-friends-live-rounds-design.md 6b). The
 * profile's Public / Private setting (`profiles.rounds_visibility`) decides; there is no per-round setting.
 */
export interface WatchFacts { viewerId: string; playerId: string; visibility: "public" | "private"; friends: boolean; blocked: boolean }

/** The answer for "show me this player's round": "not-live" covers both "not playing" and "not allowed". */
export type WatchReply = { status: "live"; round: LiveRound } | { status: "not-live" };

export function canWatch(f: WatchFacts): boolean {
  if (f.viewerId === f.playerId) return true;
  if (f.blocked) return false;
  return f.visibility === "public" || f.friends;
}

/** The inside of an event (match, team, leaderboard place): public events, or people in it. Link only isn't public. */
export function eventExtraAllowed(f: { liveVisibility: "public" | "link" | "private" | null; member: boolean }): boolean {
  return f.member || f.liveVisibility === "public";
}

export function stripEventExtra(round: LiveRound, allowed: boolean): LiveRound {
  if (allowed || !round.event) return round;
  return { ...round, event: { name: round.event.name, extra: null } };
}
