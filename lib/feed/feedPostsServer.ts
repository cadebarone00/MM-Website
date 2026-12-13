import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { appFeedPost, FEED_PAGE, feedPostFromRow, feedPostRow, type AppFeedPost, type FeedPost, type FeedPostInput } from "./feedPosts.ts";

/**
 * Feed posts on the server (supabase/app_feed_posts.sql), same shape as lib/announcements/announcementsServer.ts.
 * Service role only; callers check who's asking first (signed in for the app, platform admin for the admin page).
 * Before the SQL is run every call answers "not_installed" and the app shows an empty feed.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205"]);
export type Load<T> = { status: "ok"; value: T } | { status: "not_installed" } | { status: "failed" };
const fail = (code?: string): { status: "not_installed" } | { status: "failed" } => (MISSING.has(code ?? "") ? { status: "not_installed" } : { status: "failed" });

/** The app's feed: the newest posts that haven't been removed. */
export async function appFeed(): Promise<Load<AppFeedPost[]>> {
  const { data, error } = await db().from("app_feed_posts").select("*").is("removed_at", null).eq("is_draft", false).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(FEED_PAGE);
  if (error) return fail(error.code);
  return { status: "ok", value: (data ?? []).map((row) => appFeedPost(feedPostFromRow(row as Record<string, unknown>))) };
}

// ----------------------------------------------------------------------------------------------- admin page

export async function listFeedPosts(): Promise<Load<FeedPost[]>> {
  const { data, error } = await db().from("app_feed_posts").select("*").order("published_at", { ascending: false }).limit(200);
  if (error) return fail(error.code);
  return { status: "ok", value: (data ?? []).map((row) => feedPostFromRow(row as Record<string, unknown>)) };
}

export async function saveFeedPost(actorId: string, input: FeedPostInput, publishing: { isDraft: boolean; publishedAt: string }, id?: string): Promise<Load<FeedPost>> {
  const row = { ...feedPostRow(input), is_draft: publishing.isDraft, published_at: publishing.publishedAt };
  const query = id
    ? db().from("app_feed_posts").update(row).eq("id", id).select("*").maybeSingle()
    : db().from("app_feed_posts").insert({ ...row, created_by: actorId }).select("*").maybeSingle();
  const { data, error } = await query;
  if (error) return fail(error.code);
  return data ? { status: "ok", value: feedPostFromRow(data as Record<string, unknown>) } : { status: "failed" };
}

/** Remove (gone from the app) or bring back. */
export async function removeFeedPost(id: string, removed: boolean): Promise<"ok" | "not_installed" | "failed"> {
  const { error } = await db().from("app_feed_posts").update({ removed_at: removed ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", id);
  return error ? (MISSING.has(error.code ?? "") ? "not_installed" : "failed") : "ok";
}
