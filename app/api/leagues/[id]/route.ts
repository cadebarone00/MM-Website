import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { copyLeague, deleteLeague, endLeague, getLeague, setLeagueGroupGame, setLeagueGroups, setLeagueSettings, setLeagueStrokes, setLeagueLive, submitLeagueGroup, withLeagueLive } from "@/lib/platform/leaguesServer";
import { liveSettingsFromBody } from "@/lib/platform/liveVisibility";
import { changeFrom, dateFrom } from "@/lib/platform/leaguesRequest";
import { pushFriendRoundStarted, pushLeagueGroupFinished } from "@/lib/notifications/friendRoundPushes";
import { pushRoundAlerts } from "@/lib/notifications/roundAlertPushes";
import { pushLeagueResults } from "@/lib/notifications/eventPushes";
import { badRequest, reply, signedOut } from "@/lib/platform/codeTournamentsRequest";
import { notifyLeague, signalsAfter } from "@/lib/platform/liveSignalServer";

/** GET: the whole league (members only). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  const result = await getLeague(user.id, id);
  if (result.ok && !result.value) return NextResponse.json({ ok: false, code: "not_member" }, { status: 404 });
  if (result.ok && result.value) result.value = await withLeagueLive(result.value, user.id);
  return reply(result, (league) => ({ league, me: user.id }));
}

/**
 * POST a change (lib/platform/leagues.ts LeagueChange): "settings", "groups" and "end" (organizer); "strokes" { player,
 * hole, strokes }, "game" { group, game, inputs } and "submit" { group } (the group's scorer or the organizer).
 * "copy" { date } (organizer): a new league with the same players and settings. "visibility" { visibility, playersCanShare }
 * (organizer): The Maroon Live, who can watch.
 */
async function savePOST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  const body = await request.json().catch(() => null) as { action?: unknown; date?: unknown } | null;
  // The Maroon Live: { visibility, playersCanShare } (organizer only).
  if (body?.action === "visibility") {
    const parsed = liveSettingsFromBody(body);
    return parsed.ok ? reply(await setLeagueLive(user.id, id, parsed.settings.visibility, parsed.settings.playersCanShare), () => ({})) : badRequest();
  }
  if (body?.action === "copy") {
    const date = dateFrom(body.date);
    return date ? reply(await copyLeague(user.id, id, date), (value) => value) : badRequest();
  }
  const change = changeFrom(body);
  if (!change) return badRequest();
  switch (change.action) {
    case "settings": return reply(await setLeagueSettings(user.id, id, change.scoring, change.skins, change.pairs), () => ({}));
    case "groups": return reply(await setLeagueGroups(user.id, id, change.groups), () => ({}));
    case "strokes": {
      const saved = await setLeagueStrokes(user.id, id, change.player, change.hole, change.strokes);
      if (saved.ok) { pushFriendRoundStarted(change.player); pushRoundAlerts(change.player, change.hole); } // friends' live rounds (first score = started; sent once) + round alerts
      return reply(saved, () => ({}));
    }
    case "game": return reply(await setLeagueGroupGame(user.id, id, change.group, change.game, change.inputs), () => ({}));
    case "submit": {
      const submitted = await submitLeagueGroup(user.id, id, change.group);
      if (submitted.ok) pushLeagueGroupFinished(user.id, id, change.group); // friends' live rounds
      return reply(submitted, () => ({}));
    }
    case "end": {
      const ended = await endLeague(user.id, id);
      if (ended.ok) pushLeagueResults(user.id, id); // "Final: you finished 3rd" (owner 2026-12-06)
      return reply(ended, () => ({}));
    }
  }
}

/** DELETE: the organizer deletes the league for everyone (League Settings → Delete league). */
async function saveDELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  return reply(await deleteLeague(user.id, id), () => ({}));
}

// Phones looking at it look again after a successful save (docs/architecture/scaling.md).
export const POST = signalsAfter(({ id }: { id: string }) => notifyLeague(id), savePOST);
export const DELETE = signalsAfter(({ id }: { id: string }) => notifyLeague(id), saveDELETE);
