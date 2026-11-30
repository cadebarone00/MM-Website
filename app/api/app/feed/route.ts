import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { appFeed } from "@/lib/feed/feedPostsServer";

/** GET: Play home's Feed, newest first (supabase/app_feed_posts.sql). Not set up yet = []. Signed-in app users only. */
const headers = { "Cache-Control": "no-store" };
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", message: "Log in first." }, { status: 401, headers });
  const result = await appFeed();
  if (result.status === "failed") return NextResponse.json({ ok: false, message: "Couldn't load the feed." }, { status: 500, headers });
  return NextResponse.json({ ok: true, posts: result.status === "ok" ? result.value : [] }, { headers });
}
