import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { parseBoardAds } from "@/lib/platform/boardAds";
import { isBoardDay } from "@/lib/platform/boardEvent";

export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Sign in." }, { status: 401 });
  const day = new URL(request.url).searchParams.get("today") ?? "";
  if (!isBoardDay(day)) return NextResponse.json({ ok: false, error: "Invalid date." }, { status: 400 });
  const { data, error } = await createSupabaseServiceRoleClient().from("board_ad_schedule").select("lineup").eq("day", day).maybeSingle();
  if (error) return NextResponse.json({ ok: false, error: "Lineup unavailable." }, { status: 503 });
  return NextResponse.json({ ok: true, data: parseBoardAds(data?.lineup) ?? { left: [], right: [] } }, { headers: { "Cache-Control": "private, no-store" } });
}
