import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/** Only editions whose roster links to the signed-in golfer; used to match event cards to saved rounds. */
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Sign in to see your tournaments." }, { status: 401 });
  const db = createSupabaseServiceRoleClient();
  const players = await db.from("tournament_players").select("id").eq("profile_id", current.profile.profileId);
  if (players.error) return NextResponse.json({ ok: false, error: "Couldn't load your tournaments." }, { status: 503 });
  const playerIds = (players.data ?? []).map(p => p.id);
  if (!playerIds.length) return NextResponse.json({ ok: true, editions: [] }, { headers: { "Cache-Control": "private, no-store" } });
  const roster = await db.from("edition_roster").select("edition_id").in("tournament_player_id", playerIds);
  if (roster.error) return NextResponse.json({ ok: false, error: "Couldn't load your tournaments." }, { status: 503 });
  const ids = [...new Set((roster.data ?? []).map(r => r.edition_id))];
  if (!ids.length) return NextResponse.json({ ok: true, editions: [] }, { headers: { "Cache-Control": "private, no-store" } });
  const editions = await db.from("tournament_editions").select("id, season_year, tournaments!inner(slug)").in("id", ids);
  if (editions.error) return NextResponse.json({ ok: false, error: "Couldn't load your tournaments." }, { status: 503 });
  const rows = (editions.data ?? []).flatMap(row => {
    const tournament = Array.isArray(row.tournaments) ? row.tournaments[0] : row.tournaments;
    return tournament && typeof tournament.slug === "string" ? [{ id: row.id, year: row.season_year, slug: tournament.slug }] : [];
  });
  return NextResponse.json({ ok: true, editions: rows }, { headers: { "Cache-Control": "private, no-store" } });
}
