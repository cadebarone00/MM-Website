import { formatPoints, formatToPar, liveLeaderboard, LIVE_LOOKS, liveTeamText, opponentLabel, pillStatus, resultTone, teeClockLong, thruLabel, type LiveLook } from "./format.ts";
import type { LiveRoundActivity } from "./types.ts";

/**
 * The real iPhone Live Activity's data (spec "Live Activity in Swift"): what the app (and later the server, by push)
 * hands to Apple, in the exact shape the Swift `RoundActivityAttributes` decodes
 * (mobile/targets/widgets/RoundActivityAttributes.swift + its copy in mobile/modules/live-activity/ios/).
 * TypeScript decides every word and color here, from the tested rules in format.ts; Swift only draws it. That keeps
 * one set of rules for the drawing in the simulator, the real phone, and the server.
 * Keep the field names in step with the Swift file (liveActivityState.test.ts checks them).
 */

/** Text colors the Swift side knows: white, white at 85% / 65% (dim / faint), gold, red (under par), gray (a loss). */
export type LiveTone = "white" | "dim" | "faint" | "gold" | "red" | "gray";
/** A run of text: bold or not, in one color. A line is a few of these side by side. `s` = drawn smaller (the word "Thru"). */
export type LiveSeg = { t: string; b: boolean; c: LiveTone; s?: true };

/** Fixed for the whole round (Apple: ActivityAttributes). */
export type LiveActivityAttributes = { tripName: string; round: number; tripId: string };

/** Changes as the round goes (Apple: ContentState). */
export type LiveActivityState = {
  step: LiveRoundActivity["state"];
  /** Which colors the card uses (format.ts LIVE_LOOKS): "balata" (default) or "maroonMasters". */
  look: LiveLook;
  /** Team competition: my team first; `color` is the team's text color, already bright enough for the dark card. */
  teams: { mine: LiveTeam; other: LiveTeam } | null;
  /** Up to 3 leaderboard rows (liveLeaderboard rule). Empty = no individual competition. */
  board: { pos: string; name: string; score: string; c: LiveTone; me: boolean }[];
  /** No teams: the trip's name heads the card. Null when teams show. */
  header: string | null;
  /** Island, left of the camera, when there are no teams: my leaderboard spot ("T2"); null = the logo. */
  islandRank: string | null;
  /** Island, right of the camera: my status for this step. */
  islandRight: LiveSeg[];
  /** The card's bottom pill, left and right. */
  pillLeft: LiveSeg[];
  pillRight: LiveSeg[];
  /**
   * The small tile's bottom line (CarPlay and Apple Watch, owner 2026-12-31): the pill's words, except that before the
   * round the course always shows (you're driving there), and between rounds it leads with the next tee time and course.
   */
  carLeft: LiveSeg[];
  carRight: LiveSeg[];
  /** The tiny circle (another app's Live Activity is also running): about 3 characters. */
  tiny: LiveSeg;
};
export type LiveTeam = { name: string; points: string; color: string };

const seg = (t: string, b = false, c: LiveTone = b ? "white" : "dim"): LiveSeg => ({ t, b, c });
const parTone = (toPar: number): LiveTone => (toPar < 0 ? "red" : toPar === 0 ? "gold" : "white");
const resultColor = (result: string): LiveTone => { const tone = resultTone(result); return tone === "win" ? "gold" : tone === "loss" ? "gray" : "white"; };
const arrow = (status: string): string | null => {
  const text = status.trim().toUpperCase();
  if (text === "AS") return "AS";
  const found = /^(\d+)\s*(UP|DN|DOWN)$/.exec(text);
  return found ? `${found[1]}${found[2] === "UP" ? "▲" : "▼"}` : null;
};

/** `nowLocal`: the trip-local clock "YYYY-MM-DDTHH:mm" (for the tee-time countdown). */
export function liveActivityState(activity: LiveRoundActivity, nowLocal: string): LiveActivityState {
  const status = pillStatus(activity, nowLocal);
  const board = liveLeaderboard(activity.leaderboard ?? []).rows;
  const opponent = activity.match ? opponentLabel(activity.match.opponents) : "";
  const vs = opponent ? [seg(` vs ${opponent}`)] : [];
  const score = seg(formatToPar(activity.toPar), true, parTone(activity.toPar));
  const thru = thruLabel(activity);
  // Alternate shot (a shared ball): no score of my own, so only the hole shows (owner 2026-12-31).
  // The lock screen pill has no separators (owner 2026-12-31): "+2 Thru 15", with a smaller "Thru" tight to its number
  // (a thin space) so the score and the hole read as two things.
  const hole = (word: string): LiveSeg[] => word.startsWith("Thru ") ? [{ ...seg("Thru"), s: true }, seg(` ${word.slice(5)}`)] : [seg(word)];
  const scoreThru = (word: string): LiveSeg[] => activity.sharedBall ? hole(word) : [score, seg(" "), ...hole(word)];
  // Tee times on the pill read "2:24 PM" (the island stays "2:24": no room).
  const teeLong = activity.teeTime ? teeClockLong(activity.teeTime) : "";
  const mark = activity.match ? arrow(activity.match.status) : null;

  let pillLeft: LiveSeg[];
  let pillRight: LiveSeg[];
  let islandRight: LiveSeg[];
  let carLeft: LiveSeg[] | null = null;
  let carRight: LiveSeg[] | null = null;
  if (status.kind === "countdown") {
    carLeft = [seg("Tee "), seg(teeLong || status.clock, true), seg(` ${activity.course}`)];
    pillLeft = [seg("Tee "), seg(teeLong || status.clock, true), ...(opponent ? vs : [seg(` ${activity.course}`)])];
    pillRight = [seg(status.minutes, true)];
    islandRight = [seg(status.minutes, true), seg(` ${status.clock}`, false, "faint")];
  } else if (status.kind === "live" && activity.suspended) {
    // Play suspended (Step 5a): the delay replaces the match / round on the left; my score stays on the right.
    pillLeft = [seg("Suspended: ", false, "gold"), seg(activity.suspended, true, "gold")];
    pillRight = scoreThru(thru === "F" ? "Final" : thru);
    islandRight = [...(activity.sharedBall ? [] : [seg(status.toPar, true, parTone(activity.toPar))]), seg(activity.sharedBall ? "Paused" : " Paused", false, "gold")];
  } else if (status.kind === "live") {
    pillLeft = activity.match ? [...(mark ? [seg(mark, true, "gold")] : []), ...vs] : [seg(`Round ${activity.round} ${activity.course}`)];
    pillRight = scoreThru(thru === "F" ? "Final" : thru);
    islandRight = activity.sharedBall
      ? [...(mark ? [seg(mark, true, "gold")] : []), seg(`${mark ? " " : ""}${thru === "F" ? "F" : status.thru}`, false, "faint")]
      : [seg(status.toPar, true, parTone(activity.toPar)), ...(mark ? [seg(` ${mark}`, true, "gold")] : []), seg(` ${thru === "F" ? "F" : status.thru}`, false, "faint")];
  } else if (status.kind === "next") {
    pillLeft = activity.result ? [seg(activity.result, true, resultColor(activity.result)), ...vs] : [seg(`Round ${activity.round} `), score];
    pillRight = [seg(teeLong || status.clock, true), ...(activity.nextCourse ? [seg(` ${activity.nextCourse}`)] : [])];
    islandRight = [seg("Next ", false, "faint"), seg(status.clock, true)];
    carLeft = [seg("Next "), seg(teeLong || status.clock, true), ...(activity.nextCourse ? [seg(` ${activity.nextCourse}`)] : [])];
    carRight = activity.result ? [seg(activity.result, true, resultColor(activity.result))] : [score];
  } else {
    pillLeft = [seg(status.result, true, resultColor(status.result)), ...vs];
    pillRight = [seg("Final")];
    islandRight = [seg(status.result, true, resultColor(status.result))];
  }

  const look: LiveLook = activity.look ?? "balata";
  const team = (side: NonNullable<LiveRoundActivity["teams"]>["mine"]): LiveTeam => ({ name: side.name, points: side.label ?? formatPoints(side.points), color: liveTeamText(side.onDark, LIVE_LOOKS[look].card) });
  return {
    step: activity.state, look,
    teams: activity.teams ? { mine: team(activity.teams.mine), other: team(activity.teams.other) } : null,
    board: board.map((row) => ({ pos: row.position, name: row.name, score: row.label ?? formatToPar(row.toPar), c: row.label ? "white" : parTone(row.toPar), me: row.me })),
    header: activity.teams ? null : activity.groupName,
    islandRank: activity.teams ? null : activity.leaderboard?.find((row) => row.me)?.position ?? null,
    islandRight, pillLeft, pillRight,
    carLeft: carLeft ?? pillLeft, carRight: carRight ?? pillRight,
    tiny: seg(status.tiny, true, status.kind === "result" ? resultColor(status.result) : "gold"),
  };
}

export function liveActivityAttributes(activity: LiveRoundActivity): LiveActivityAttributes {
  // `round` is the Live Activity's own number (how the phone and the server tell two apart), not always the round's.
  return { tripName: activity.groupName, round: activity.activityNumber ?? activity.round, tripId: activity.groupId };
}
