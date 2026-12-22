import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { whatsNewFor } from "@/lib/releases/releasesServer";

/**
 * GET ?platform=ios|android&build=<build number> — the "What's new" highlights HQ picked for this app build
 * (owner 2026-12-21; HQ → Releases). { ok, whatsNew: { id, title, lines } | null }.
 */
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Log in first." }, { status: 401, headers });
  const url = new URL(request.url);
  const platform = url.searchParams.get("platform");
  const build = url.searchParams.get("build") ?? "";
  if ((platform !== "ios" && platform !== "android") || !/^[0-9.]{1,20}$/.test(build)) return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400, headers });
  const whatsNew = await whatsNewFor(platform, build).catch(() => null);
  return NextResponse.json({ ok: true, whatsNew }, { headers });
}
