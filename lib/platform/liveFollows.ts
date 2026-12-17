/**
 * Balata Live → Follow (project_specs.md "Balata Live — Follow", owner 2026-12-16). Following needs an account (signed out:
 * "Create an account to follow", nothing saved). Pure; safe to import anywhere.
 */
import { shortCount } from "./matchComments.ts";

export type FollowEventKind = "trip" | "tournament" | "league";
export type FollowPerson = { profileId: string; name: string; username: string | null; photoUrl: string | null };
export type FollowerSummary = { count: number; people: FollowPerson[] };

/** How many faces Home shows. */
export const FOLLOW_FACES = 3;

/** Every follow counts (`total` when the server counted them); faces = followers we could load, newest first, up to 3. */
export function followerSummary(rows: { profileId: string | null; createdAt: string }[], people: Map<string, FollowPerson>, total?: number): FollowerSummary {
  const faces = rows.filter((r) => r.profileId && people.has(r.profileId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, FOLLOW_FACES).map((r) => people.get(r.profileId!)!);
  return { count: total ?? rows.length, people: faces };
}

/** "" for none, "12", "1.2K". */
export const followCountLabel = (count: number) => count > 0 ? shortCount(count) : "";

/** A watch code from the URL ("w2-abcd" → "W2ABCD"), or null. Same shape as /api/watch/[code]. */
export function parseFollowCode(code: string): string | null {
  const clean = code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return /^W[A-Z0-9]{5}$/.test(clean) ? clean : null;
}

/** Who gets a follower push: nobody until the owner approves its wording; each follower once; never a trip member (they get the trip's own). */
export function followPushPlan(approved: boolean, followers: string[], members: string[]): string[] {
  if (!approved) return [];
  const skip = new Set(members);
  return [...new Set(followers)].filter((id) => !skip.has(id));
}
