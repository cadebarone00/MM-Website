/**
 * One competition round's settings (Competition → Format → a round) and the points math built on them.
 * Preview only: nothing here is stored or scored yet.
 */

/** Formats from the competition chart: how many players each side of a match has, a one-line summary and the basic rules. */
export const ROUND_FORMATS = [
  { name: "Singles", perSide: 1, summary: "1 v 1, everyone plays their own ball.", rules: [
    "Two players go head to head.",
    "Each plays their own ball the whole hole.",
    "Lower score wins the hole; the same score halves (ties) it.",
    "Whoever wins more holes wins the match.",
  ] },
  { name: "Fourball", perSide: 2, summary: "2 v 2 best ball.", rules: [
    "Two players per side, each playing their own ball.",
    "On every hole, only the better score of each pair counts.",
    "Lower team score wins the hole; the same score halves it.",
    "Also called Best Ball.",
  ] },
  { name: "Alternate Shot", perSide: 2, summary: "2 v 2, one ball per side, partners take turns.", rules: [
    "Each side plays one ball and the partners alternate shots until it's holed.",
    "One partner tees off on the odd holes, the other on the even holes.",
    "Lower team score wins the hole.",
    "Also called Foursomes.",
  ] },
  { name: "Chapman", perSide: 2, summary: "2 v 2, both drive, swap, pick one, then alternate.", rules: [
    "Both partners tee off.",
    "They swap balls and each hits the partner's ball for the second shot.",
    "The side picks the better ball, and the partners alternate shots with it until it's holed.",
    "Lower team score wins the hole. Also called Pinehurst.",
  ] },
  { name: "Scramble", perSide: 2, summary: "Team picks the best shot every time.", rules: [
    "Every player on the side hits.",
    "The side picks the best shot, and everyone plays their next shot from that spot.",
    "Repeat until the ball is holed; the side records one score.",
    "Lower team score wins the hole.",
  ] },
  { name: "Shamble", perSide: 2, summary: "Best drive, then everyone plays their own ball.", rules: [
    "Every player on the side tees off and the side picks the best drive.",
    "From there, each player plays their own ball into the hole.",
    "The side's best score on the hole counts.",
    "Lower team score wins the hole.",
  ] },
  { name: "Stroke Play", perSide: 1, summary: "Count every shot; lowest total wins.", rules: [
    "Every player plays their own ball and counts every stroke.",
    "Add up the strokes for the whole round.",
    "Lowest total wins.",
    "With handicap, strokes are taken off to give a net score.",
  ] },
  { name: "Stableford", perSide: 1, summary: "Points for each hole's score; most points wins.", rules: [
    "Each hole earns points from the score compared with par.",
    "Double bogey or worse 0 · Bogey 1 · Par 2 · Birdie 3 · Eagle 4 · Albatross 5.",
    "Add the points for the round.",
    "Most points wins.",
  ] },
  // School-golf style (owner 2026-12-08): everyone plays, the team's best scores count, the round pays its points.
  { name: "Counting Scores", perSide: 1, summary: "Everyone plays; the team's best scores count.", rules: [
    "Everyone on each team plays their own ball for the whole round.",
    "Each team adds up its best scores (the round's Count, e.g. 4 of 5).",
    "Lower team total wins the round's points; a tie splits them.",
    "With handicap, each player's net total counts.",
  ] },
  // Balata Press in a trip (owner 2026-12-17): lib/platform/tripPress.ts scores it; the match pays like any match.
  { name: "Press Singles", perSide: 1, summary: "1 v 1 Balata Press: bank a point or press for the margin.", rules: [
    "Win a hole: bank 1 point, or press for the number of strokes you won by.",
    "A press is settled on the next hole: win it and collect the margin, tie it for 0, lose it and the other side gets 1.",
    "The final hole can't be pressed.",
    "More press points wins the match; level is halved.",
  ] },
  { name: "Press Fourball", perSide: 2, summary: "2 v 2 Balata Press: best ball wins the hole, worst ball sets the margin.", rules: [
    "Each player plays their own ball; the side's best score wins the hole.",
    "The margin is the winning side's best score against the losing side's worst.",
    "Win a hole: bank 1 point or press for the margin; the next hole settles it.",
    "More press points wins the match; level is halved.",
  ] },
] as const;
export type RoundFormat = (typeof ROUND_FORMATS)[number]["name"];

export const MATCH_TYPES = ["Match Play", "Stroke Play"] as const;
export type MatchType = (typeof MATCH_TYPES)[number];

export const SCORING_OPTIONS = ["Gross", "Net", "Both"] as const;
export type Scoring = (typeof SCORING_OPTIONS)[number];
export type NassauPoints = [front9: number, back9: number, total: number];

export type RoundCompSettings = {
  /** Players playing in this round's competition. */
  players: number;
  /** Points one match is worth (per Nassau segment when Nassau is on). */
  pointsPerMatch: number;
  matchType: MatchType;
  /** Nassau: front 9, back 9 and overall each pay the match's points. */
  nassau: boolean;
  /** Optional custom Nassau awards; absent older trips keep the historical half / half / full split. */
  nassauPoints?: NassauPoints;
  scoring: Scoring;
  format: RoundFormat;
  /** Counting Scores: how many of each team's scores count (1 up to everyone; default 4). */
  count?: number;
  /** Counting Scores: count each team's best stroke totals (default) or best Stableford point totals (owner 2026-12-16). */
  countBy?: "strokes" | "stableford";
};

export const COUNTING_SCORES = "Counting Scores";
export const DEFAULT_COUNT = 4;
/** A Counting Scores round is always worth exactly 1 point (owner 2026-12-14), whatever "points per match" says. */
export const COUNTING_POINTS = 1;
export const isCountingScores = (settings: Pick<RoundCompSettings, "format"> | null | undefined) => settings?.format === COUNTING_SCORES;
/** The round's Count, kept in range. */
export const countOf = (settings: Pick<RoundCompSettings, "count">) => Math.max(1, Math.min(100, Math.trunc(settings.count ?? DEFAULT_COUNT) || DEFAULT_COUNT));

/** Nassau segment awards; older saved rounds retain the historical half / half / full split. */
export function nassauPointsOf(settings: Pick<RoundCompSettings, "pointsPerMatch" | "nassauPoints">): NassauPoints {
  const points = settings.nassauPoints;
  return points && points.length === 3 && points.every((n) => Number.isFinite(n) && n >= 0)
    ? points : [settings.pointsPerMatch / 2, settings.pointsPerMatch / 2, settings.pointsPerMatch];
}

export function defaultRoundComp(players: number): RoundCompSettings {
  return { players, pointsPerMatch: 1, matchType: "Match Play", nassau: false, scoring: "Gross", format: "Singles" };
}

export function playersPerSide(format: RoundFormat): number {
  return ROUND_FORMATS.find(item => item.name === format)?.perSide ?? 1;
}

/** Match play: every match is two sides of the format's size. Stroke play has no matches. */
export function roundMatches(settings: RoundCompSettings): number {
  if (settings.matchType !== "Match Play" || isCountingScores(settings)) return 0;
  return Math.floor(Math.max(0, settings.players) / (playersPerSide(settings.format) * 2));
}

/** Players left over after the matches are filled (they don't fit a full match). */
export function playersLeftOver(settings: RoundCompSettings): number {
  if (settings.matchType !== "Match Play" || isCountingScores(settings)) return 0;
  return Math.max(0, settings.players) - roundMatches(settings) * playersPerSide(settings.format) * 2;
}

/** What one match pays in total across its segments. */
export function pointsPerMatchTotal(settings: RoundCompSettings): number {
  return settings.nassau ? nassauPointsOf(settings).reduce((sum, points) => sum + points, 0) : settings.pointsPerMatch;
}

/**
 * A group's size (owner 2026-12-31, golf context): a round's groups hold 1 to 5 players (the organizer's − / +), and the
 * groups decide the round's matches, never the player count. A group with no saved size is a 4-some (every trip before this).
 * Saved as setup `groupSizes[<round key>]`, one number per group, in the same order as `teeTimes[<round key>]`.
 */
export const GROUP_SIZES = [1, 2, 3, 4, 5] as const;
export const DEFAULT_GROUP_SIZE = 4;
export const groupSizeOf = (sizes: readonly unknown[] | null | undefined, group: number): number =>
  (GROUP_SIZES as readonly unknown[]).includes(sizes?.[group]) ? sizes![group] as number : DEFAULT_GROUP_SIZE;

/**
 * How many more players a round's groups can take (owner 2026-12-31): all the groups together never hold more than the
 * trip is set up for (Trip Settings → Players). A 2-player trip: one 2-some, and no room for a third. 0 = full.
 */
export const groupRoomLeft = (sizes: readonly number[], players: number): number =>
  Math.max(0, players - sizes.reduce((sum, size) => sum + size, 0));

/**
 * Head-to-head matches one group holds, in the round's one format. Singles: a 2-some is 1 match, a 4-some is 2, a 3-some
 * is 1 match plus one extra player (no match that round: their score still counts for the Individual, Skins and stats);
 * a 5-some is 2 matches plus one extra; a player alone has none. Two-a-side formats: only a 4-some or 5-some makes a match.
 */
export function matchesInGroup(format: RoundFormat, size: number = DEFAULT_GROUP_SIZE): number {
  return Math.floor(size / (playersPerSide(format) * 2));
}

/** Saved selection results one group holds: a Counting Scores round's "matches" are whole groups. */
export function selectionGroupsInGroup(format: RoundFormat, size: number = DEFAULT_GROUP_SIZE): number {
  return format === "Counting Scores" ? 1 : matchesInGroup(format, size);
}

/** Which group (0 = the first) match `match` plays in. Past the saved groups, and with no sizes saved, groups are 4-somes. */
export function groupOfMatch(format: RoundFormat, match: number, sizes?: readonly unknown[] | null): number {
  const groups = sizes?.length ?? 0;
  let first = 0;
  for (let group = 0; group < groups; group++) {
    const holds = selectionGroupsInGroup(format, groupSizeOf(sizes, group));
    if (match < first + holds) return group;
    first += holds;
  }
  return groups + Math.floor((match - first) / Math.max(1, selectionGroupsInGroup(format)));
}

/**
 * Extra players (owner 2026-12-31): once a round's groups have sizes saved and somebody is placed, players in no group
 * take the groups' open places, first group first. That is how a 3-some's third player (no match) still plays with it.
 * `groups` and `everyone` are player places; rounds with no saved sizes, or with nobody placed yet, come back unchanged.
 */
export function fillOpenPlaces(groups: number[][], sizes: readonly unknown[] | null | undefined, everyone: number[]): number[][] {
  if (!sizes?.length || !groups.some((group) => group.length)) return groups;
  const placed = new Set(groups.flat());
  const waiting = everyone.filter((place) => !placed.has(place));
  return groups.map((group, index) => {
    const open = index < sizes.length ? Math.max(0, groupSizeOf(sizes, index) - group.length) : 0;
    return open ? [...group, ...waiting.splice(0, open)] : group;
  });
}

/**
 * The round's match count (owner 2026-12-09): the round's groups decide it when the organizer has added any (each group
 * its size: see matchesInGroup; with or without a time set); otherwise the player count, for the points shown before then.
 */
export function roundMatchCount(settings: RoundCompSettings, teeTimes?: readonly string[] | null, sizes?: readonly unknown[] | null): number {
  if (settings.matchType !== "Match Play" || isCountingScores(settings)) return 0;
  return teeTimes?.length ? teeTimes.reduce((sum, _time, group) => sum + matchesInGroup(settings.format, groupSizeOf(sizes, group)), 0) : roundMatches(settings);
}

/** Players the round's groups hold (null when there are no groups). */
export function playersForTeeSlots(settings: RoundCompSettings, teeTimes?: readonly string[] | null, sizes?: readonly unknown[] | null): number | null {
  if (!teeTimes?.length) return null;
  return teeTimes.reduce((sum, _time, group) => sum + groupSizeOf(sizes, group), 0);
}

/** Total points available this round = matches × what each match pays (×3 with Nassau). Matches come from the groups when set. */
export function roundPointsAvailable(settings: RoundCompSettings, teeTimes?: readonly string[] | null, sizes?: readonly unknown[] | null): number {
  if (isCountingScores(settings)) return COUNTING_POINTS; // the round itself pays 1 point
  return roundMatchCount(settings, teeTimes, sizes) * pointsPerMatchTotal(settings);
}

/** A tee time holds up to 4 players: two 1 v 1 matches, or one 2 v 2 match. */
export function matchesPerTeeTime(format: RoundFormat): number {
  return Math.max(1, Math.floor(4 / (playersPerSide(format) * 2)));
}

/** Saved selection results per tee time: a Counting Scores round's "matches" are whole tee groups (owner 2026-12-16). */
export function selectionGroupsPerTeeTime(format: RoundFormat): number {
  return format === "Counting Scores" ? 1 : matchesPerTeeTime(format);
}

/** Tee times a match-play round needs for all its matches (16 players of Fourball = 4 matches = 4 tee times). */
export function teeTimesNeeded(settings: RoundCompSettings): number {
  if (isCountingScores(settings)) return Math.ceil(Math.max(0, settings.players) / 4); // everyone plays, in fours
  return Math.ceil(roundMatches(settings) / matchesPerTeeTime(settings.format));
}
