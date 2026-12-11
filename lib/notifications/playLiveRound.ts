import { holeRange } from "@/lib/platform/personalRound";
import type { SharedRound } from "@/lib/platform/sharedRoundTypes";
import type { MyLiveRound } from "./myLiveRound.ts";

/** The signed-in player's saved, shared Play round. Local-only fallback rounds aren't on the server. */
export function playLiveRound(round: SharedRound, profileId: string, now: Date, includeFinal = false): MyLiveRound | null {
  const player = round.players.find(p => p.profileId === profileId && p.status === "joined");
  if (!player || (!includeFinal && (round.status !== "live" || player.submittedAt))) return null;
  const final = round.status !== "live" || !!player.submittedAt;
  const [start, end] = holeRange(round.setup.holes);
  const scores = round.holes.filter(h => h.profileId === profileId && h.hole > start && h.hole <= end && h.strokes !== null);
  const id = `play-${round.id}`;
  return { key: `${id}:1`, nowLocal: now.toISOString().slice(0, 16), activity: {
    groupId: id, groupName: "Play Round", round: 1, course: round.setup.course.name, playerName: player.name,
    toPar: scores.reduce((sum, h) => sum + h.strokes! - (round.setup.course.par[h.hole - 1] ?? 4), 0),
    thru: scores.length, holes: end - start === 9 ? 9 : 18, position: null, match: null, leaderboard: [], teams: null,
    state: final ? "final" : "live", teeTime: null, result: null, updatedAt: now.toISOString(),
  } };
}
