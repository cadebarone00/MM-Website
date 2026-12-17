import { holeRange } from "@/lib/platform/personalRound";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import { OVER_MINUTES, type MyLiveRound } from "./myLiveRound.ts";
import { localNow } from "./reminders.ts";

/** Play's Starting Round (Round Moments Step 3, owner 2026-12-16): a scheduled Play round pops up 30 min before its tee. */
export const PLAY_STARTING_MINUTES = 30;

/**
 * The signed-in player's saved, shared Play round. Local-only fallback rounds aren't on the server.
 * Post Round (Round Moments Step 3): after I submit, it stays up as Final for 60 minutes, then goes. `includeFinal`
 * (the push sender) always gets the final picture so it can end the activity.
 */
export function playLiveRound(round: SharedRound, profileId: string, now: Date, includeFinal = false): MyLiveRound | null {
  const player = round.players.find(p => p.profileId === profileId && p.status === "joined");
  if (!player) return null;
  const final = round.status !== "live" || !!player.submittedAt;
  if (final && !includeFinal) {
    const submitted = player.submittedAt ? Date.parse(player.submittedAt) : NaN;
    if (!(now.getTime() - submitted < OVER_MINUTES * 60_000)) return null;
  }
  const [start, end] = holeRange(round.setup.holes);
  const scores = round.holes.filter(h => h.profileId === profileId && h.hole > start && h.hole <= end && h.strokes !== null);
  const id = `play-${round.id}`;
  return { key: `${id}:1`, nowLocal: now.toISOString().slice(0, 16), activity: {
    groupId: id, groupName: "Play Round", round: 1, course: round.setup.course.name, playerName: player.name,
    toPar: scores.reduce((sum, h) => sum + h.strokes! - (round.setup.course.par[h.hole - 1] ?? 4), 0),
    thru: scores.length, holes: end - start === 9 ? 9 : 18, position: null, match: null, leaderboard: [], teams: null,
    state: final ? "final" : "live", teeTime: null, result: null, updatedAt: now.toISOString(), look: "balata",
  } };
}

/**
 * A scheduled Play round 30 minutes (or less) before its tee time: the Starting Round card with a countdown, in the
 * round's own time zone. Null outside that window. `groupId` "play-lobby-…" opens the app (no round page yet).
 */
export function scheduledPlayActivity(lobby: { id: string; course: string; scheduledAt: string; timeZone: string }, playerName: string, now: Date): MyLiveRound | null {
  const tee = Date.parse(lobby.scheduledAt);
  if (!Number.isFinite(tee) || tee <= now.getTime() || tee - now.getTime() > PLAY_STARTING_MINUTES * 60_000) return null;
  const id = `play-lobby-${lobby.id}`;
  return { key: `${id}:1`, nowLocal: localNow(lobby.timeZone, now), activity: {
    groupId: id, groupName: "Play Round", round: 1, course: lobby.course || "Your round", playerName, toPar: 0, thru: 0, holes: 18,
    position: null, match: null, leaderboard: [], teams: null, state: "pre", teeTime: localNow(lobby.timeZone, new Date(tee)),
    result: null, updatedAt: now.toISOString(), look: "balata",
  } };
}
