import "server-only";
import { createHash } from "node:crypto";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCodeTournament } from "@/lib/platform/codeTournamentsServer";
import { finalStandingRows } from "@/lib/platform/codeTournaments";
import { getLeague } from "@/lib/platform/leaguesServer";
import { leaderboard } from "@/lib/platform/leagues";
import { toParLabel } from "@/lib/platform/liveRounds";
import type { EventKind } from "@/lib/platform/eventInvites";
import { finalPlaces, movesText, planMatchPushes, roundList, savedTeams, teamLabel, type PlacedSpot, type TeamChange } from "./eventPushPlans.ts";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";
import { catalogEntry } from "./catalog.ts";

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

/**
 * Reopen Matches (owner 2026-12-31): the organizer or a co-organizer opened confirmed matches back up. The players who
 * held a Predict pick on those matches hear that it was returned. The "your matches are set" mark for these rounds is
 * forgotten, so the next Confirm tells every player their matches again.
 */
export function pushMatchesReopened(tripId: string, rounds: { key: string; number: number }[], holders: string[]) {
  run(async () => {
    if (!rounds.length) return;
    await db().from("push_reminders_sent").delete().eq("key", `matches-set:${tripId}:${rounds.map((r) => r.key).sort().join(",")}`.slice(0, 200));
    if (!holders.length) return;
    await sendPush({ to: holders, kind: "predictPicksReturned", values: { Rounds: roundList(rounds.map((r) => r.number)), Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/**
 * The teams were saved (Save Teams, or the Team Draft confirmed): each player hears their team. Once per set of teams.
 * `skip`: players who hear "You're the captain of {Team}" from the same save instead (owner 2026-12-24: no doubles).
 */
export function pushTeamsSet(tripId: string, values: Record<string, unknown>, memberIds: string[], skip: string[] = []) {
  run(async () => {
    const teams = savedTeams(values, memberIds).filter((t) => t.players.length);
    if (!teams.length || !await claim(`teams-set:${tripId}:${short(JSON.stringify(teams))}`)) return;
    const trip = await tripName(tripId);
    for (const team of teams) {
      const to = team.players.filter((id) => !skip.includes(id));
      if (to.length) await sendPush({ to, kind: "teamsSet", values: { Team: team.name, Trip: trip, "Trip ID": tripId }, groupId: tripId });
    }
  });
}

/** Everyone who has joined the trip (accepted members with an account). */
async function tripMembers(tripId: string): Promise<string[]> {
  const { data } = await db().from("golf_trip_members").select("profile_id").eq("golf_trip_id", tripId).eq("invitation_status", "accepted");
  return [...new Set(((data ?? []) as { profile_id: string | null }[]).flatMap((m) => (m.profile_id ? [m.profile_id] : [])))];
}

/** The organizer re-locked the teams after moving people (owner 2026-12-13): the whole trip, except whoever locked them,
 *  hears one notification (a trade, one move, or the list). Once per locked set of teams. */
export function pushTeamsChanged(tripId: string, change: TeamChange, values: Record<string, unknown>, actorId: string) {
  if (!change) return;
  run(async () => {
    if (!await claim(`teams-changed:${tripId}:${short(JSON.stringify(change))}:${short(JSON.stringify(values.submittedTeams ?? null))}`)) return;
    const to = (await tripMembers(tripId)).filter((id) => id !== actorId);
    if (!to.length) return;
    const moved = change.kind === "teamTrade" ? [change.a, change.b] : change.kind === "teamMove" ? [change.move] : change.moves;
    const who = await names(moved.map((m) => m.profileId));
    const nameOf = (id: string) => who.get(id) ?? "A golfer";
    const base = { Trip: await tripName(tripId), "Trip ID": tripId };
    if (change.kind === "teamTrade") {
      await sendPush({ to, kind: "teamTrade", groupId: tripId, values: { ...base, Player: nameOf(change.a.profileId), Team: teamLabel(values, change.a.team), "Player 2": nameOf(change.b.profileId), "Team 2": teamLabel(values, change.b.team) } });
    } else if (change.kind === "teamMove") {
      await sendPush({ to, kind: "teamMove", groupId: tripId, values: { ...base, Player: nameOf(change.move.profileId), Team: teamLabel(values, change.move.team) } });
    } else {
      await sendPush({ to, kind: "teamsChanged", groupId: tripId, values: { ...base, Moves: movesText(change.moves.map((m) => ({ name: nameOf(m.profileId), team: teamLabel(values, m.team) }))) } });
    }
  });
}

/** The organizer removed a player who had joined (owner 2026-12-13): everyone still on the trip, except whoever removed them. */
export function pushTripMemberRemoved(tripId: string, removedId: string, actorId: string) {
  run(async () => {
    if (!await claim(`removed:trip:${tripId}:${removedId}:${new Date().toISOString().slice(0, 16)}`)) return;
    const to = (await tripMembers(tripId)).filter((id) => id !== actorId && id !== removedId);
    if (!to.length) return;
    const who = (await names([removedId])).get(removedId) ?? "A golfer";
    await sendPush({ to, kind: "tripMemberRemoved", values: { Player: who, Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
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

/** Someone joined (any way in): a trip tells everyone on it (owner 2026-12-13); a Tourney / League its organizer. Once per person. */
export function pushEventJoined(kind: EventKind, eventId: string, joinerId: string, skip: string | null = null) {
  run(async () => {
    const audience = kind === "trip" ? [...new Set([...await tripMembers(eventId), ...await organizers(kind, eventId)])] : await organizers(kind, eventId);
    const to = audience.filter((id) => id !== joinerId && id !== skip);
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

/**
 * Trip roles (owner 2026-12-17): a captain / co-captain who lost the role hears it (removed or replaced). Clears their
 * "You're the captain" claim, so being given the role again sends it again. Sends only once the wording is approved.
 */
export function pushTeamRoleRemoved(tripId: string, profileId: string, team: number, role: "captain" | "co-captain", values: Record<string, unknown> | null) {
  run(async () => {
    await db().from("push_reminders_sent").delete().eq("key", `team-role:${tripId}:${team}:${role}:${profileId}`);
    if (!catalogEntry("teamRoleRemoved").approved) return;
    if (!await claim(`team-role-off:${tripId}:${team}:${role}:${profileId}:${Math.floor(Date.now() / 60_000)}`)) return;
    const names = Array.isArray(values?.teamNames) ? values!.teamNames as unknown[] : [];
    const teamName = typeof names[team] === "string" && (names[team] as string).trim() ? (names[team] as string).trim() : `Team ${String.fromCharCode(65 + team)}`;
    await sendPush({ to: [profileId], kind: "teamRoleRemoved", values: { Role: role, Team: teamName, Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

/** Trip roles (owner 2026-12-17): made co-organizer, or that role taken away. Once per change. */
export function pushCoOrganizer(tripId: string, profileId: string, added: boolean) {
  run(async () => {
    const kind = added ? "coOrganizer" as const : "coOrganizerRemoved" as const;
    if (!catalogEntry(kind).approved) return;
    if (!await claim(`co-org:${added ? "on" : "off"}:${tripId}:${profileId}:${Math.floor(Date.now() / 60_000)}`)) return;
    await sendPush({ to: [profileId], kind, values: { Trip: await tripName(tripId), "Trip ID": tripId }, groupId: tripId });
  });
}

