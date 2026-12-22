import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { highlightsFrom } from "@/lib/releases/releases";
import { listReleases, saveHighlights } from "@/lib/releases/releasesServer";

/**
 * HQ → Releases (platform admins only; supabase/app_releases.sql).
 *   GET                                   every app build, newest first, with its changes and highlights
 *   PATCH { id, title, lines }            what players see once after updating to that build (up to 5 lines)
 */
const headers = { "Cache-Control": "no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status, headers });

async function admin() {
  const check = await requirePlatformAdmin();
  return check.status === "ok" ? "ok" : check.status === "signed-out" ? "signed-out" : null;
}

export async function GET() {
  const who = await admin();
  if (who !== "ok") return fail(who === "signed-out" ? 401 : 403, who === "signed-out" ? "Log in first." : "Platform admins only.");
  const releases = await listReleases();
  return NextResponse.json({ ok: true, setUp: releases !== null, releases: releases ?? [] }, { headers });
}

export async function PATCH(request: Request) {
  const who = await admin();
  if (who !== "ok") return fail(who === "signed-out" ? 401 : 403, who === "signed-out" ? "Log in first." : "Platform admins only.");
  const body = await request.json().catch(() => null) as { id?: unknown } | null;
  if (typeof body?.id !== "string" || !UUID.test(body.id)) return fail(400, "Which build?");
  const parsed = highlightsFrom(body);
  if (!parsed.ok) return fail(400, parsed.error);
  return await saveHighlights(body.id, parsed.title, parsed.lines) ? NextResponse.json({ ok: true }, { headers }) : fail(500, "Couldn't save. Try again.");
}
