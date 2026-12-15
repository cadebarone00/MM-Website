/**
 * Play home Feed: posts the developers write on /admin → Feed posts (project_specs.md "Play home: Invites + On The Range
 * side by side, and the Feed", 2026-11-30). Pure, unit-tested: what an admin may save, and "2 days ago".
 * The server is lib/feed/feedPostsServer.ts (supabase/app_feed_posts.sql); the app shows them on Play home.
 */

export type FeedButton = { label: string; action: "screen" | "link"; target: string };
export interface FeedPost {
  id: string; title: string; body: string; imageUrl: string | null; button: FeedButton | null;
  publishedAt: string; removedAt: string | null; isDraft: boolean;
  /** Shows the gold "SPONSORED POST" tag on the card. */
  sponsored: boolean;
}
/** What the app gets: only what it shows. */
export type AppFeedPost = Pick<FeedPost, "id" | "title" | "body" | "imageUrl" | "button" | "publishedAt" | "sponsored">;
export type FeedPostInput = Pick<FeedPost, "title" | "body" | "imageUrl" | "button" | "sponsored">;

export const FEED_LIMITS = { title: 80, body: 500, button: 24 } as const;
/** How many posts the app gets (newest first). */
export const FEED_PAGE = 30;
/** App pages a button may open (website paths, mapped in the app like notification taps). */
const SCREEN = /^\/(?!\/)[A-Za-z0-9/_\-?=&#.]{0,200}$/;
const HTTPS = /^https:\/\/\S+$/;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max + 1) : "");

/** An admin's form → a saveable post, or the first problem in plain words. */
export function feedPostFromBody(body: unknown): { ok: true; value: FeedPostInput } | { ok: false; error: string } {
  const r = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const title = text(r.title, FEED_LIMITS.title), message = text(r.body, FEED_LIMITS.body);
  if (!title) return { ok: false, error: "Add a title." };
  if (title.length > FEED_LIMITS.title) return { ok: false, error: `The title can be ${FEED_LIMITS.title} characters at most.` };
  if (message.length > FEED_LIMITS.body) return { ok: false, error: `The text can be ${FEED_LIMITS.body} characters at most.` };
  const imageUrl = typeof r.imageUrl === "string" && r.imageUrl.trim() ? r.imageUrl.trim() : null;
  if (imageUrl && !HTTPS.test(imageUrl)) return { ok: false, error: "The picture must be an https:// link." };
  let button: FeedButton | null = null;
  const raw = r.button && typeof r.button === "object" ? r.button as Record<string, unknown> : null;
  const label = raw ? text(raw.label, FEED_LIMITS.button) : "";
  const target = raw && typeof raw.target === "string" ? raw.target.trim() : "";
  if (raw && (label || target)) {
    if (!label) return { ok: false, error: "The button needs words." };
    if (label.length > FEED_LIMITS.button) return { ok: false, error: `Button words can be ${FEED_LIMITS.button} characters at most.` };
    const action = raw.action === "link" ? "link" : "screen";
    if (action === "link" && !HTTPS.test(target)) return { ok: false, error: `"${label}" needs an https:// link.` };
    if (action === "screen" && !SCREEN.test(target)) return { ok: false, error: `"${label}" needs an app page like /golf-trips.` };
    button = { label, action, target };
  }
  return { ok: true, value: { title, body: message, imageUrl, button, sponsored: r.sponsored === true } };
}

/** "Just now", "5 min ago", "3 hours ago", "Yesterday", "4 days ago", then the date ("Nov 2" / "Nov 2, 2025"). */
export function postedAgo(iso: string, now: number): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";
  const minutes = Math.max(0, Math.floor((now - then) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  const date = new Date(then), year = date.getFullYear() !== new Date(now).getFullYear();
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}) });
}

/** A database row → a FeedPost (a bad button is dropped rather than shown). */
export function feedPostFromRow(row: Record<string, unknown>): FeedPost {
  const b = row.button && typeof row.button === "object" ? row.button as Record<string, unknown> : null;
  const button = b && typeof b.label === "string" && typeof b.target === "string" && (b.action === "screen" || b.action === "link")
    ? { label: b.label, action: b.action, target: b.target } as FeedButton : null;
  return {
    id: String(row.id), title: String(row.title ?? ""), body: String(row.body ?? ""), imageUrl: (row.image_url as string | null) ?? null,
    button, publishedAt: String(row.published_at), removedAt: (row.removed_at as string | null) ?? null, isDraft: row.is_draft === true, sponsored: row.sponsored === true,
  };
}
/** What the app gets. */
export const appFeedPost = ({ id, title, body, imageUrl, button, publishedAt, sponsored }: FeedPost): AppFeedPost => ({ id, title, body, imageUrl, button, publishedAt, sponsored });
/** A post input → database columns. */
export const feedPostRow = (p: FeedPostInput) => ({ title: p.title, body: p.body, image_url: p.imageUrl, button: p.button, sponsored: p.sponsored, updated_at: new Date().toISOString() });
