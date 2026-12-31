/**
 * One notification shape for every surface: the phone notification (push payload), the bell list and the top banner.
 * Spec: project_specs.md → "Notifications — native App Store app".
 */
/** Every notification type comes from the master list (catalog.ts): kinds, Settings switches, wording, icons. */
export { NOTIFICATION_KINDS, type NotificationKind } from "./catalog.ts";
import type { NotificationKind } from "./catalog.ts";

export type AppNotification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** In-app path opened on tap, e.g. "/golf-trips/<id>#momentum". */
  link: string;
  /** The group (trip / tournament) it belongs to. Phone notifications from one group stack together. */
  groupId: string;
  groupName: string;
  /** ISO time. */
  createdAt: string;
  read: boolean;
  /** The one golfer it's about (a birdie streak, a join request, a submitted card), if any: their avatar shows on the
   *  right of the phone notification, the bell row and the top banner. No person (tee time, round final) = no avatar. */
  person?: { name: string; photoUrl?: string | null } | null;
};

/** What the Live Activity shows during a live round. The Swift widget decodes `liveActivityContent()` of this. */
export type LiveRoundActivity = {
  groupId: string;
  groupName: string;
  round: number;
  /**
   * The Live Activity's own number, when it isn't the round's: after my group submits, the result shows in a FRESH
   * Live Activity numbered round + AFTER_ROUND (myLiveRound.ts). Unset = the round's number.
   */
  activityNumber?: number;
  /** The course as tight spots show it: `courseDisplayName()` (organizer short name, else the automatic one). */
  course: string;
  playerName: string;
  /** Strokes against par so far (−2 = two under). */
  toPar: number;
  /** Holes finished so far. */
  thru: number;
  holes: 9 | 18;
  /** Leaderboard spot, e.g. "T2". Null when the trip has no leaderboard. */
  position: string | null;
  /** Match play: status from my side ("2 UP", "AS", "1 DN") and the other side's player(s) — two for pairs formats
   *  like fourball. Shown with `opponentLabel()`. Null when not in a match. */
  match: { status: string; opponents: string[] } | null;
  /** Individual leaderboard, in leaderboard order (`liveLeaderboard()` picks the 3 rows shown). Empty = no leaderboard. */
  leaderboard?: LeaderboardRow[];
  /** While over: the next round's course, shortened the same way. */
  nextCourse?: string | null;
  /** Team competition: my team first. Null = no teams. */
  teams?: { mine: TeamScore; other: TeamScore } | null;
  /** Where the round is (spec: Live Activity lifecycle): pre = popped up 60 min before tee time; live = the organizer
   *  started the round; over = everyone in the group submitted (next round still to come); final = after the last round. */
  state: "pre" | "live" | "over" | "final";
  /** Trip-local tee time "YYYY-MM-DDTHH:mm": this round's while pre, the next round's while over. Null = none set. */
  teeTime: string | null;
  /** My finished match, e.g. "W 3&2", "L 2&1", "Halved". Null until the match is over. */
  result: string | null;
  /** ISO time of the last score. */
  updatedAt: string;
  /** Which colors (format.ts LIVE_LOOKS): the Maroon Masters trip = "maroonMasters"; everything else (and absent) = Balata. */
  look?: "balata" | "maroonMasters";
  /** Play suspended (Round Moments Step 5a): "Rain delay", "Frost delay" or the organizer's reason; absent = playing. */
  suspended?: string | null;
  /** A shared-ball round (alternate shot): I have no score of my own, so the pill shows my match and the hole, no "+2". */
  sharedBall?: boolean;
};

/**
 * `color` = the team color; `onDark` = that color as the app shows it on dark maroon (TeamColor.onDark).
 * `label`: a trip won by strokes shows each team's total to par here ("+6") instead of points (owner 2026-12-31).
 */
export type TeamScore = { name: string; color: string; onDark: string; points: number; label?: string };

/** One leaderboard line: position as the leaderboard shows it ("1", "T2"), whole-tournament score to par. */
export type LeaderboardRow = { position: string; name: string; toPar: number; me: boolean;
  /** Shown instead of the to-par score: Stableford points ("34"), "WD", or "—" for no score yet (owner 2026-12-31). */
  label?: string };
