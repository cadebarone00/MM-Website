import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getMyPlayerRounds } from "@/lib/platform/playerRoundsServer";
import type { ProfileHistoryRound } from "@/lib/platform/playerRoundsRows";
import { inviteActivity, mergeActivity, roundActivity, type ActivityItem } from "./myActivity";
import { myEventInvites } from "@/lib/platform/eventInvitesServer";
import type { ProfileId } from "./profileIdentity";

/**
 * Your Activity (owner 2026-12-02): finished rounds, trips created / joined, leagues and tourneys joined, and friends
 * made by request, and waiting friend invites, for the signed-in golfer only (the id comes from the session). A source that fails (or isn't set up)
 * is just left out.
 */
export async function myActivity(me: ProfileId): Promise<ActivityItem[]> {
  const db = createSupabaseServiceRoleClient();
  const rows = <T,>(reply: { data: unknown; error: unknown }) => (reply.error ? [] : ((reply.data ?? []) as T[]));
  const one = <T,>(v: T | T[] | null | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

  const [rounds, trips, leagues, tourneys, friends, invites] = await Promise.all([
    getMyPlayerRounds(me).catch(() => ({ status: "unavailable" as const })),
    db.from("golf_trip_members").select("golf_trip_id, role, created_at, golf_trips(name)").eq("profile_id", me).eq("invitation_status", "accepted").limit(60),
    db.from("league_players").select("league_id, joined_at, leagues(name)").eq("profile_id", me).limit(60),
    db.from("code_tournament_players").select("tournament_id, joined_at, code_tournaments(name)").eq("profile_id", me).limit(60),
    db.from("profile_friend_requests").select("id, from_profile, to_profile, responded_at, created_at").eq("status", "accepted").or(`from_profile.eq.${me},to_profile.eq.${me}`).limit(60),
    myEventInvites(me).catch(() => null),
  ]);

  const roundItems = rounds.status === "ok" ? rounds.rounds.filter((r) => !r.removedFromProfile).map((r) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { profileId, scorecardSubmissionId, tournamentPlayerId, removedFromProfile, provenance, ...shown } = r;
    return roundActivity(shown as ProfileHistoryRound);
  }) : [];
  const tripItems = rows<{ golf_trip_id: string; role: string; created_at: string; golf_trips: { name: string } | { name: string }[] | null }>(trips)
    .map((t): ActivityItem => ({ kind: "trip", id: `trip:${t.golf_trip_id}`, at: t.created_at, title: one(t.golf_trips)?.name ?? "", label: t.role === "organizer" ? "Created Trip" : "Joined Trip", tripId: t.golf_trip_id }));
  const leagueItems = rows<{ league_id: string; joined_at: string; leagues: { name: string } | { name: string }[] | null }>(leagues)
    .map((l): ActivityItem => ({ kind: "league", id: `league:${l.league_id}`, at: l.joined_at, title: one(l.leagues)?.name ?? "", label: "Joined League", leagueId: l.league_id }));
  const tourneyItems = rows<{ tournament_id: string; joined_at: string; code_tournaments: { name: string } | { name: string }[] | null }>(tourneys)
    .map((t): ActivityItem => ({ kind: "tourney", id: `tourney:${t.tournament_id}`, at: t.joined_at, title: one(t.code_tournaments)?.name ?? "", label: "Joined Tourney" }));

  const friendRows = rows<{ id: string; from_profile: string; to_profile: string; responded_at: string | null; created_at: string }>(friends);
  const otherIds = friendRows.map((f) => (f.from_profile === me ? f.to_profile : f.from_profile));
  const people = otherIds.length ? rows<{ id: string; display_name: string | null; username: string | null }>(await db.from("profiles").select("id, display_name, username").in("id", otherIds)) : [];
  const friendItems = friendRows.map((f): ActivityItem => {
    const other = people.find((p) => p.id === (f.from_profile === me ? f.to_profile : f.from_profile));
    return { kind: "friend", id: `friend:${f.id}`, at: f.responded_at ?? f.created_at, title: other?.display_name ?? "", label: "New Friend", username: other?.username ?? null };
  });

  // Waiting friend invites (spec "Join pages", 2026-12-16): tap = the Join page.
  const inviteItems = invites?.ok && Array.isArray(invites.value) ? invites.value.map(inviteActivity) : [];

  return mergeActivity([roundItems, tripItems, leagueItems, tourneyItems, friendItems, inviteItems]);
}
