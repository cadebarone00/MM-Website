import { NextResponse } from "next/server";
import { feedPostFromBody } from "@/lib/feed/feedPosts";
import { listFeedPosts, removeFeedPost, saveFeedPost } from "@/lib/feed/feedPostsServer";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

/**
 * Feed posts admin (platform admins only; supabase/app_feed_posts.sql). Same shape as /api/admin/announcements.
 *   GET                             every post (removed ones too)
 *   POST { ...post }                publish a new post now
 *   PATCH { id, ...post }           edit
 *   PATCH { id, removed: boolean }  remove from the app / bring back
 */
const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });
const NOT_INSTALLED = "The feed isn't set up in the database yet (run supabase/app_feed_posts.sql).";

async function admin() {
  const check = await requirePlatformAdmin();
  return check.status === "ok" ? check.userId : check.status === "signed-out" ? "signed-out" : null;
}

export async function GET() {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const result = await listFeedPosts();
  if (result.status !== "ok") return fail(result.status === "not_installed" ? 503 : 500, result.status === "not_installed" ? NOT_INSTALLED : "Couldn't load the posts.");
  return NextResponse.json({ ok: true, posts: result.value }, { headers });
}

async function save(request: Request, editing: boolean) {
  const who = await admin();
  if (who === "signed-out") return fail(401, "Log in first.");
  if (!who) return fail(403, "Platform admins only.");
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const id = typeof body?.id === "string" && UUID.test(body.id) ? body.id : undefined;
  if (editing && !id) return fail(400, "Which post?");
  if (editing && typeof body?.removed === "boolean") {
    const r = await removeFeedPost(id!, body.removed);
    return r === "ok" ? NextResponse.json({ ok: true }, { headers }) : fail(r === "not_installed" ? 503 : 500, r === "not_installed" ? NOT_INSTALLED : "Couldn't save that.");
  }
  const parsed = feedPostFromBody(body);
  if (!parsed.ok) return fail(400, parsed.error);
  const isDraft = body?.isDraft === true;
  const date = body?.publishedAt == null ? new Date() : new Date(String(body.publishedAt));
  if (!Number.isFinite(date.getTime())) return fail(400, "Choose a valid publishing date and time.");
  const result = await saveFeedPost(who, parsed.value, { isDraft, publishedAt: date.toISOString() }, editing ? id : undefined);
  if (result.status !== "ok") return fail(result.status === "not_installed" ? 503 : 500, result.status === "not_installed" ? NOT_INSTALLED : "Couldn't save the post.");
  return NextResponse.json({ ok: true, post: result.value }, { headers });
}
export const POST = (request: Request) => save(request, false);
export const PATCH = (request: Request) => save(request, true);
