import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { parseBoardAds } from "@/lib/platform/boardAds";
import { isBoardDay } from "@/lib/platform/boardEvent";

export async function PUT(request: Request) {
  const admin = await requirePlatformAdmin();
  if (admin.status !== "ok") return NextResponse.json({ ok: false, error: "Not authorized." }, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 4_100_000) return NextResponse.json({ ok: false, error: "Lineup is too large." }, { status: 413 });
  const body = await request.json().catch(() => null) as { day?: unknown; lineup?: unknown } | null;
  const day = body?.day, lineup = parseBoardAds(body?.lineup);
  if (typeof day !== "string" || !isBoardDay(day) || !lineup || JSON.stringify(lineup).length > 4_000_000) return NextResponse.json({ ok: false, error: "Invalid lineup." }, { status: 400 });
  const { error } = await createSupabaseServiceRoleClient().from("board_ad_schedule").upsert({ day, lineup, updated_at: new Date().toISOString() });
  return error ? NextResponse.json({ ok: false, error: "Could not publish the lineup." }, { status: 503 }) : NextResponse.json({ ok: true });
}
