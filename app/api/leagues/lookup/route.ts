import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { findLeague } from "@/lib/platform/leaguesServer";
import { reply, signedOut } from "@/lib/platform/codeTournamentsRequest";
import { eventPlayers } from "@/lib/platform/joinPlayersServer";

/** GET ?code=LG7-K2Q: what that code opens (before joining); `league: null` when no league has it. */
export async function GET(request: Request) {
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (code.replace(/[^A-Za-z0-9]/g, "").length !== 6) return NextResponse.json({ ok: true, league: null });
  const found = await findLeague(user.id, code);
  // Who's in, for the app's Join page (spec "Join pages", 2026-12-16).
  const players = found.ok && found.value ? await eventPlayers("league", found.value.id, user.id) : [];
  return reply(found, (league) => ({ league, players }));
}
