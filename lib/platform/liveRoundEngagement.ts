import { canWatch, type WatchFacts } from "./liveRoundWatch.ts";
import type { LiveRound } from "./liveRounds.ts";
import type { CommentPhase } from "./roundCommentMoments.ts";

/**
 * Live round reactions + comments (docs/superpowers/specs/2026-12-07-live-round-reactions-comments-design.md, approved
 * 2026-12-07). The pure rules: the 6 emojis, the golfer's setting, who may join in, and when the golfer's bundled summary
 * is due. Stored by supabase/live_round_engagement.sql; read and written by liveRoundEngagementServer.ts.
 */

/** Owner 2026-12-07: fire, clap, star eyes, loudly crying, anxious sweat, grimace. */
export const REACTIONS = ["🔥", "👏", "🤩", "😭", "😰", "😬"] as const;
export type Reaction = (typeof REACTIONS)[number];
export const isReaction = (value: unknown): value is Reaction => (REACTIONS as readonly unknown[]).includes(value);

/** Where a reaction sits: the scorecard, or one stat row (`stat:par4`). */
export type ReactionTarget = "card" | `stat:${string}`;
export const isReactionTarget = (value: unknown): value is ReactionTarget =>
  typeof value === "string" && (value === "card" || /^stat:[A-Za-z0-9]{1,30}$/.test(value));

export const COMMENT_MAX = 280;

/** The golfer's setting. Saved null = the default for their profile level. */
export type EngagementSetting = "everyone" | "friends" | "off";
export const isEngagementSetting = (value: unknown): value is EngagementSetting => value === "everyone" || value === "friends" || value === "off";

/**
 * WHO can join in, from Edit profile (owner 2026-12-07): Public starts Everyone; Private is Friends only and can never be
 * Everyone. On / off is per round (Golf Settings default → Start Round), not here; an old saved "off" reads as the default.
 */
export function effectiveSetting(saved: string | null | undefined, visibility: "public" | "private"): Exclude<EngagementSetting, "off"> {
  const value = saved === "everyone" || saved === "friends" ? saved : visibility === "public" ? "everyone" : "friends";
  return visibility === "private" ? "friends" : value;
}
/** The choices Edit profile offers for a profile level (a Private profile has only Friends only). */
export const settingChoices = (visibility: "public" | "private"): EngagementSetting[] => visibility === "public" ? ["everyone", "friends"] : ["friends"];
/** The round's own switch (owner 2026-12-07): off for this round turns the who-setting off. */
export const withRoundSwitch = (who: EngagementSetting, roundOn: boolean): EngagementSetting => (roundOn ? who : "off");

/** May this viewer see and add reactions / comments on the player's round? The golfer always sees their own. */
export function canEngage(facts: WatchFacts, setting: EngagementSetting): boolean {
  if (facts.viewerId === facts.playerId) return true;
  if (!canWatch(facts) || setting === "off") return false;
  return setting === "everyone" || facts.friends;
}

/** One round's key: its kind + source ("play:<id>", "trip:<tripId>:<round>", …). The player is stored beside it. */
export const roundKey = (round: Pick<LiveRound, "kind" | "sourceId">) => `${round.kind}:${round.sourceId}`;

/** What the sheet shows: each target's emoji counts + my pick, and the comments (oldest first). */
export type ReactionSummary = { counts: Partial<Record<Reaction, number>>; total: number; mine: Reaction | null };
/** phase + hole = the moment it was sent (roundCommentMoments.ts); both missing / null on old comments and old servers. */
export type LiveComment = { id: string; authorId: string; name: string; username: string | null; photoUrl: string | null; body: string; at: string; mine: boolean; canDelete: boolean;
  phase?: CommentPhase | null; hole?: number | null };
/** The database answered "no such column": supabase/live_round_comment_moments.sql isn't run yet, so read / write without the moment. */
export const isMissingColumn = (error: { code?: string } | null | undefined): boolean => error?.code === "42703" || error?.code === "PGRST204";
export type Engagement = { on: boolean; setting: EngagementSetting; reactions: Record<string, ReactionSummary>; comments: LiveComment[] };

/** Merge old saved-only and live reactions, keeping the most recent choice per person and spot. */
export function latestReactions<T extends { target: string; reactor: string; created_at: string }>(rows: T[]): T[] {
  const latest = new Map<string, T>();
  for (const row of rows) {
    const key = JSON.stringify([row.target, row.reactor]);
    const previous = latest.get(key);
    if (!previous || row.created_at > previous.created_at) latest.set(key, row);
  }
  return [...latest.values()];
}

/** Counts per target from raw reaction rows, with the viewer's own pick. */
export function summarize(rows: { target: string; reactor: string; emoji: string }[], viewerId: string): Record<string, ReactionSummary> {
  const out: Record<string, ReactionSummary> = {};
  for (const row of rows) {
    if (!isReaction(row.emoji)) continue;
    const entry = (out[row.target] ??= { counts: {}, total: 0, mine: null });
    entry.counts[row.emoji] = (entry.counts[row.emoji] ?? 0) + 1;
    entry.total += 1;
    if (row.reactor === viewerId) entry.mine = row.emoji;
  }
  return out;
}

/** The emojis to show on a spot: most used first (ties in the set's order), up to `limit`. */
export function topReactions(summary: ReactionSummary | undefined, limit = 3): Reaction[] {
  if (!summary) return [];
  return REACTIONS.filter((r) => (summary.counts[r] ?? 0) > 0).sort((a, b) => (summary.counts[b] ?? 0) - (summary.counts[a] ?? 0)).slice(0, limit);
}

/**
 * The golfer's bundled summary (owner 2026-12-07: not at a fixed time). During the round, due when there's new activity
 * since the last summary (a comment, or 3+ reactions), it's gone quiet for 10 minutes, the last summary was 45+ minutes
 * ago and fewer than 3 have gone out. After they finish: one final wrap-up for anything not yet covered.
 */
export const SUMMARY_QUIET_MS = 10 * 60_000;
export const SUMMARY_GAP_MS = 45 * 60_000;
export const SUMMARY_MAX_DURING = 3;
export type SummaryFacts = {
  finished: boolean; now: number;
  /** Activity since the last summary (none sent = since the start). */
  newComments: number; newReactions: number; lastActivityAt: number | null;
  sentDuring: number; lastSentAt: number | null; finalSent: boolean;
  /** Part 3 (2026-12-24): new followers, likes, and people it was sent to in Messages, since the last summary. */
  newFollows?: number; newLikes?: number; newSends?: number;
  /** A trip round followed before it starts: nothing until it's live. */
  upcoming?: boolean;
};
/** After the wrap-up: one "later" update at most this often, for new likes / sends / comments. */
export const SUMMARY_LATER_GAP_MS = 24 * 3_600_000;
export function summaryDue(f: SummaryFacts): "during" | "final" | "later" | null {
  if (f.upcoming) return null;
  const follows = f.newFollows ?? 0, likes = f.newLikes ?? 0, sends = f.newSends ?? 0;
  const anything = f.newComments > 0 || f.newReactions > 0 || follows > 0 || likes > 0 || sends > 0;
  if (f.finished) {
    if (!f.finalSent) return anything ? "final" : null;
    // Days after: new likes / sends / comments, once a day, after it's gone quiet (follows end with the round).
    const later = likes > 0 || sends > 0 || f.newComments > 0;
    if (!later || f.lastSentAt === null || f.lastActivityAt === null) return null;
    if (f.now - f.lastSentAt < SUMMARY_LATER_GAP_MS || f.now - f.lastActivityAt < SUMMARY_QUIET_MS) return null;
    return "later";
  }
  const enough = f.newComments >= 1 || f.newReactions >= 3 || follows >= 1 || likes >= 3 || sends >= 1;
  if (!enough || f.lastActivityAt === null || f.sentDuring >= SUMMARY_MAX_DURING) return null;
  if (f.now - f.lastActivityAt < SUMMARY_QUIET_MS) return null;
  if (f.lastSentAt !== null && f.now - f.lastSentAt < SUMMARY_GAP_MS) return null;
  return "during";
}

/** "12 reactions and 4 comments" / "3 reactions" / "1 comment". */
export function activityLine(reactions: number, comments: number): string {
  return activityLineAll({ follows: 0, likes: 0, comments, reactions, sends: 0 });
}

/** "8 new followers, 12 likes, 4 comments and sent to 3 people" (Part 3, 2026-12-24): only the parts with a number. */
export function activityLineAll(c: { follows: number; likes: number; comments: number; reactions: number; sends: number }): string {
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const parts = [
    c.follows ? plural(c.follows, "new follower", "new followers") : "",
    c.likes ? plural(c.likes, "like", "likes") : "",
    c.reactions ? plural(c.reactions, "reaction", "reactions") : "",
    c.comments ? plural(c.comments, "comment", "comments") : "",
    c.sends ? `sent to ${plural(c.sends, "person", "people")}` : "",
  ].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "";
}
