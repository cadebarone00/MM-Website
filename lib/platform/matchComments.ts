/**
 * The match box's comments row (project_specs.md "Match boxes — frosted glass look + comments row", owner 2026-12-16).
 * Comments belong to one player's round (liveRoundEngagement.ts); a match's comments = every comment on the rounds of
 * the players in that match, for that trip round, with each commenter shown once.
 */

/** Up to this many commenter pictures on the box (like the example's stacked faces). */
export const MATCH_COMMENT_FACES = 4;

export type CommentPerson = { id: string; name: string; photoUrl: string | null };
/** One player's round, as the server sends it: comments on (false = hidden for everyone), how many, newest people first. */
export type PlayerCommentSummary = { on: boolean; count: number; people: CommentPerson[] };
/** One match's row. on false = every player's comments are off (the row shows only the pill). */
export type MatchCommentSummary = { on: boolean; count: number; people: CommentPerson[] };

/** One player's round from its comments (any order): newest commenter first, each once. */
export function playerCommentSummary(on: boolean, comments: { authorId: string; name: string; photoUrl: string | null; at: string }[]): PlayerCommentSummary {
  if (!on) return { on: false, count: 0, people: [] };
  const newest = [...comments].sort((a, b) => b.at.localeCompare(a.at));
  const seen = new Map<string, CommentPerson>();
  for (const c of newest) if (!seen.has(c.authorId)) seen.set(c.authorId, { id: c.authorId, name: c.name, photoUrl: c.photoUrl });
  return { on: true, count: comments.length, people: [...seen.values()] };
}

/** A match from its players' rounds (missing = not loaded / no account: counts as nothing, not as off). */
export function matchCommentSummary(players: (PlayerCommentSummary | null | undefined)[]): MatchCommentSummary {
  const known = players.filter((p): p is PlayerCommentSummary => !!p);
  const on = known.length === 0 || known.some((p) => p.on);
  const people = new Map<string, CommentPerson>();
  for (const p of known) if (p.on) for (const person of p.people) if (!people.has(person.id)) people.set(person.id, person);
  return { on, count: known.reduce((sum, p) => sum + (p.on ? p.count : 0), 0), people: [...people.values()] };
}

/** "1 COMMENT", "12 COMMENTS", "1.1K COMMENTS", "NO COMMENTS YET". */
export function commentCountLabel(count: number): string {
  if (count <= 0) return "NO COMMENTS YET";
  return `${shortCount(count)} ${count === 1 ? "COMMENT" : "COMMENTS"}`;
}
/** The bubble after the faces: how many more people than the faces shown ("+3", "1.1K"). */
export function shortCount(n: number): string {
  if (n < 1000) return String(n);
  const k = Math.floor(n / 100) / 10;
  return `${k % 1 === 0 ? k.toFixed(0) : k}K`;
}
