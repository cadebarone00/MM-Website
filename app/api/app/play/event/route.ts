import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { getUserGolfTripsForProfile } from "@/lib/platform/golfTripsServer";
import { listMyLeagues } from "@/lib/platform/leaguesServer";
import { listMyCodeTournaments } from "@/lib/platform/codeTournamentsServer";
import { chooseBoardEvent, isBoardDay, type BoardEvent } from "@/lib/platform/boardEvent";
import { loadLegacyPlayingRows, loadLegacyPastRows } from "@/lib/platform/legacyTournaments";

export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, error: "Sign in to see your events." }, { status: 401 });
  const requested = new URL(request.url).searchParams.get("today") ?? "";
  const today = isBoardDay(requested) ? requested : new Date().toISOString().slice(0, 10);
  const id = current.profile.profileId;
  const [trips, leagues, tourneys, legacyPlaying, legacyPast] = await Promise.all([getUserGolfTripsForProfile(current), listMyLeagues(id), listMyCodeTournaments(id), loadLegacyPlayingRows(id).catch(() => []), loadLegacyPastRows(id).catch(() => [])]);
  if (trips.status !== "ok" || (!leagues.ok && leagues.code !== "not_installed") || (!tourneys.ok && tourneys.code !== "not_installed")) return NextResponse.json({ ok: false, error: "Couldn't load your events." }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  const events: BoardEvent[] = [
    ...trips.trips.map(t => ({ kind: "trip" as const, id: t.id, name: t.name, start: t.startDate, end: t.endDate, ended: t.status === "ended" })),
    ...(leagues.ok ? leagues.value : []).map(l => ({ kind: "league" as const, id: l.id, name: l.name, start: l.date, end: l.date, ended: l.status === "ended" })),
    ...(tourneys.ok ? tourneys.value : []).filter(t => t.firstDate && t.lastDate).map(t => ({ kind: "tourney" as const, id: t.id, name: t.name, start: t.firstDate!, end: t.lastDate!, ended: t.status === "ended" })),
    ...[...legacyPlaying.map(t => ({ t, ended: false })), ...legacyPast.map(t => ({ t, ended: true }))].flatMap(({ t, ended }) => {
      const match = /^\/play\/([a-z0-9-]+)\/(\d{4})/.exec(t.href) ?? /^\/t\/([a-z0-9-]+)\/(\d{4})/.exec(t.href);
      return match && t.startDate && t.endDate ? [{ kind: "legacy" as const, id: `${match[1]}~${match[2]}`, name: `${t.name} ${t.year}`, start: t.startDate, end: t.endDate, ended }] : [];
    }),
  ];
  return NextResponse.json({ ok: true, data: chooseBoardEvent(events, today) }, { headers: { "Cache-Control": "private, no-store" } });
}
