import "server-only";
import { createHash } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCodeTournament } from "@/lib/platform/codeTournamentsServer";
import { finalStandingRows } from "@/lib/platform/codeTournaments";
import { getLeague } from "@/lib/platform/leaguesServer";
import { leaderboard } from "@/lib/platform/leagues";
import { toParLabel } from "@/lib/platform/liveRounds";
import type { EventKind } from "@/lib/platform/eventInvites";
import { finalPlaces, planMatchPushes, roundList, savedTeams, type PlacedSpot } from "./eventPushPlans.ts";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";

/**
 * More notifications (owner-approved 2026-12-06, project_specs.md "More notifications"): matches set, teams set,
 * captain / co-captain, tourney and league results, someone joined. Fired after the save, without waiting: a failure
 * never changes what the organizer sees. Each one is claimed once in push_reminders_sent (supabase/push_reminders.sql),
 * so a repeated tap or two paths for the same event never send it twice.
 */
const db = () => createSupabaseServiceRoleClient();
const run = inBackground; // kept running until sent
const short = (text: string) => createHash("sha1").update(text).digest("hex").slice(0, 16);

/** True only the first time (push_reminders_sent). Not installed = never claimed = nothing sent. */
async function claim(key: string): Promise<boolean> {
  const { error } = await db().from("push_reminders_sent").insert({ key: key.slice(0, 200) });
  return !error;
}
async function tripName(tripId: string): Promise<string> {
  const { data } = await db().from("golf_trips").select("name").eq("id", tripId).maybeSingle();
  return (data as { name?: string } | null)?.name ?? "your trip";
}
async function names(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await db().from("profiles").select("id, display_name, username").in("id", ids);
  return new Map(((data ?? []) as { id: string; display_name?: string | null; username?: string | null }[])
    .map((p) => [p.id, p.display_name?.trim() || p.username || "a golfer"]));
}

/** The organizer confirmed Match Selection (one round, or a box of rounds): each placed player hears their match(es). */
export function pushMatchesSet(tripId: string, rounds: { key: string; number: number; spots: PlacedSpot[] }[]) {
  run(async () => {
    if (!rounds.length || !await claim(`matches-set:${tripId}:${rounds.map((r) => r.key).sort().join(",")}`)) return;
    const who = await names([...new Set(rounds.flatMap((r) => r.spots.map((s) => s.profileId)))]);
    const trip = await tripName(tripId);
    for (const push of planMatchPushes(rounds, (id) => who.get(id) ?? "a golfer")) {
      if (push.round !== null && push.matchup) await sendPush({ to: [push.profileId], kind: "matchSet", values: { Round: push.round, Matchup: push.matchup, Trip: trip, "Trip ID": tripId }, groupId: tripId });
      else await sendPush({ to: [push.profileId], kind: "matchesSet", values: { Rounds: roundList(push.rounds), Trip: trip, "Trip ID": tripId }, groupId: tripId });
    }
  });
}

/** The teams were saved (Save Teams, or the Team Draft confirmed): each player hears their team. Once per set of teams. */
export function pushTeamsSet(tripId: string, values: Record<string, unknown>, memberIds: string[]) {
  run(async () => {
    const teams = savedTeams(values, memberIds).filter((t) => t.players.length);
    if (!teams.length || !await claim(`teams-set:${tripId}:${short(JSON.stringify(teams))}`)) return;
    const trip = await tripName(tripId);
    for (const team of teams) await sendPush({ to: team.players, kind: "teamsSet", values: { Team: team.name, Trip: trip, "Trip ID": tripId }, groupId: tripId });
  });
}

/** Someone was made a saved team's captain or co-captain. */
export function pushTeamRole(tripId: string, profileId: string, team: number, role: "captain" | "co-captain", values: Record<string, unknown>) {
  run(async () => {
    if (!await claim(`team-role:${tripId}:${team}:${role}:${profileId}`)) return;
    const names = Array.isArray(values.teamNames) ? values.teamNames as unknown[] : [];
    const teamName = typeof names[team] === "string" && (names[team] as string).trim() ? (names[team] as string).trim() : `Team ${String.fromCharCode(65 + team)}`;
    await sendPush({ to: [profileId], kind: "teamRole", values: { Role: role, Team: teamName, Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/** The organizer ended a tourney: every player with a score hears their final place. */
export function pushTourneyResults(organizerId: string, tourneyId: string) {
  run(async () => {
    const got = await getCodeTournament(organizerId, tourneyId);
    if (!got.ok || !got.value || !await claim(`results:tourney:${tourneyId}`)) return;
    const t = got.value;
    for (const row of finalPlaces(finalStandingRows(t))) {
      await sendPush({ to: [row.profileId], kind: "tourneyResults", values: { Place: row.place, Tourney: t.name, Score: row.strokes, ToPar: toParLabel(row.toPar), "Tourney ID": t.id }, groupId: t.id });
    }
  });
}

/** The organizer ended a league round: every player with a score hears their place. */
export function pushLeagueResults(organizerId: string, leagueId: string) {
  run(async () => {
    const got = await getLeague(organizerId, leagueId);
    if (!got.ok || !got.value || !await claim(`results:league:${leagueId}`)) return;
    const league = got.value;
    const rows = leaderboard(league, league.scoring).flatMap((r) => r.total === null || r.toPar === null ? [] : [{ profileId: r.profileId, strokes: r.total, toPar: r.toPar }]);
    for (const row of finalPlaces(rows)) {
      await sendPush({ to: [row.profileId], kind: "leagueResults", values: { Place: row.place, League: league.name, Score: row.strokes, ToPar: toParLabel(row.toPar), "League ID": league.id }, groupId: league.id });
    }
  });
}

/** The people who run an event (never the person who joined, never `skip`: they already heard "accepted"). */
async function organizers(kind: EventKind, eventId: string): Promise<string[]> {
  if (kind === "trip") {
    const [{ data: owners }, { data: co }] = await Promise.all([
      db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", eventId).eq("role", "organizer"),
      db().from("golf_trip_co_organizers").select("member_id").eq("golf_trip_id", eventId),
    ]);
    const ids = ((owners ?? []) as { profile_id: string | null }[]).map((m) => m.profile_id);
    const memberIds = ((co ?? []) as { member_id: string }[]).map((c) => c.member_id);
    if (memberIds.length) {
      const { data } = await db().from("golf_trip_members").select("profile_id").in("id", memberIds);
      ids.push(...((data ?? []) as { profile_id: string | null }[]).map((m) => m.profile_id));
    }
    return [...new Set(ids.filter((id): id is string => !!id))];
  }
  const { data } = await db().from(kind === "tourney" ? "code_tournaments" : "leagues").select("organizer").eq("id", eventId).maybeSingle();
  const organizer = (data as { organizer?: string } | null)?.organizer;
  return organizer ? [organizer] : [];
}

/** Someone joined a Trip / Tourney / League (any way in): its organizer(s), once per person. */
export function pushEventJoined(kind: EventKind, eventId: string, joinerId: string, skip: string | null = null) {
  run(async () => {
    const to = (await organizers(kind, eventId)).filter((id) => id !== joinerId && id !== skip);
    if (!to.length || !await claim(`joined:${kind}:${eventId}:${joinerId}`)) return;
    const who = (await names([joinerId])).get(joinerId) ?? "A golfer";
    if (kind === "trip") {
      await sendPush({ to, kind: "tripJoined", values: { Player: who, Trip: await tripName(eventId), "Trip ID": eventId }, groupId: eventId });
      return;
    }
    const { data } = await db().from(kind === "tourney" ? "code_tournaments" : "leagues").select("name").eq("id", eventId).maybeSingle();
    const name = (data as { name?: string } | null)?.name ?? (kind === "tourney" ? "your tourney" : "your league");
    await sendPush(kind === "tourney"
      ? { to, kind: "tourneyJoined", values: { Player: who, Tourney: name, "Tourney ID": eventId }, groupId: eventId }
      : { to, kind: "leagueJoined", values: { Player: who, League: name, "League ID": eventId }, groupId: eventId });
  });
}
