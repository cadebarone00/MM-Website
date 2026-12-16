/**
 * Balata Live → Follow (project_specs.md "Balata Live — Follow", owner 2026-12-16). Anyone watching can follow: a signed-in
 * account (gets updates) or, signed out, this browser (counted once; "Create an account to get updates"). Faces are accounts
 * only; the count is every follow. Pure; safe to import anywhere.
 */
import { shortCount } from "./matchComments.ts";

export type FollowEventKind = "trip" | "tournament" | "league";
export type FollowPerson = { profileId: string; name: string; username: string | null; photoUrl: string | null };
export type FollowerSummary = { count: number; people: FollowPerson[] };

/** Signed-out follows from one network per hour (owner 2026-12-16: one person can't run the count up). */
export const ANON_FOLLOWS_PER_HOUR = 20;
/** How many faces Home shows. */
export const FOLLOW_FACES = 3;

const BROWSER_ID = /^[A-Za-z0-9_-]{22,64}$/;
export function isBrowserId(value: string | null | undefined): value is string {
  return typeof value === "string" && BROWSER_ID.test(value);
}

/** A new random browser id: 32 url-safe characters. */
export function newBrowserId(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => chars[b & 63]).join("");
}

/** Every follow counts (`total` when the server counted them); faces = followers with an account, newest first, up to 3. */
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

/** The caller's network for the follow limit (review fix 2026-12-16): the platform's own header (Vercel sets x-real-ip), else
 *  the LAST x-forwarded-for hop (the one our proxy added); never the first hop, which the caller can write. */
export function clientIp(headers: Headers): string {
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real;
  const hops = (headers.get("x-forwarded-for") ?? "").split(",").map((h) => h.trim()).filter(Boolean);
  return hops.at(-1) ?? "unknown";
}
