import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { findCodeTournament } from "./codeTournamentsServer.ts";
import { findLeague } from "./leaguesServer.ts";
import { myEventInvites, type Result } from "./eventInvitesServer.ts";
import { eventPlayers } from "./joinPlayersServer.ts";
import { tripDestination } from "./destinationsServer.ts";
import type { EventKind } from "./eventInvites.ts";
import type { InviteJoinView } from "./joinPlayers.ts";

/** Where each kind keeps its friend invites (supabase/event_friend_invites.sql my_event_invites). */
const INVITES: Record<EventKind, { table: string; event: string; person: string }> = {
  trip: { table: "golf_trip_members", event: "golf_trip_id", person: "invited_profile" },
  tourney: { table: "code_tournament_invites", event: "tournament_id", person: "profile_id" },
  league: { table: "league_invites", event: "league_id", person: "profile_id" },
};

/**
 * The Join page for a friend's invite (Messages card, Activity; spec "Join pages", owner 2026-12-16): the event, whether
 * the invite is still open (or I'm already in), and who's in. Only the person invited can read it; anyone else = null.
 */
export async function inviteJoinView(me: string, kind: EventKind, inviteId: string): Promise<Result<InviteJoinView | null>> {
  try {
    const db = createSupabaseServiceRoleClient();
    const where = INVITES[kind];
    const { data: row, error } = await db.from(where.table).select(`${where.event}, ${where.person}`).eq("id", inviteId).maybeSingle();
    if (error) return { ok: false, code: "failed" };
    const invite = row as Record<string, string | null> | null;
    if (!invite || invite[where.person] !== me) return { ok: true, value: null };
    const eventId = invite[where.event] as string;

    const waiting = await myEventInvites(me);
    const open = waiting.ok ? waiting.value.find((i) => i.kind === kind && i.inviteId === inviteId) ?? null : null;
    const base = { kind, inviteId, eventId, inviterName: open?.inviterName ?? null, needsHandicap: open?.needsHandicap ?? false };

    if (kind === "trip") {
      const [trip, people] = await Promise.all([
        db.from("golf_trips").select("id, name, destination, start_date, end_date").eq("id", eventId).maybeSingle(),
        db.from("golf_trip_members").select("profile_id, display_name, role, invitation_status").eq("golf_trip_id", eventId).in("invitation_status", ["accepted"]),
      ]);
      const t = trip.data as { id: string; name: string; destination: string; start_date: string; end_date: string } | null;
      if (!t) return { ok: true, value: null };
      const members = (people.data ?? []) as { profile_id: string | null; display_name: string; role: string }[];
      const member = members.some((m) => m.profile_id === me);
      const status = member ? "member" : open ? "open" : "closed";
      const [players, destination] = await Promise.all([eventPlayers("trip", eventId, me), tripDestination(eventId)]);
      return { ok: true, value: { ...base, status, players, destination,
        trip: { tripId: t.id, tripName: t.name, destination: t.destination, startDate: t.start_date, endDate: t.end_date,
          organizerName: members.find((m) => m.role === "organizer")?.display_name ?? null, status: member ? "member" : "open" } } };
    }

    const { data: head } = await db.from(kind === "tourney" ? "code_tournaments" : "leagues").select("code").eq("id", eventId).maybeSingle();
    const code = (head as { code: string } | null)?.code;
    if (!code) return { ok: true, value: null };
    const found = kind === "tourney" ? await findCodeTournament(me, code) : await findLeague(me, code);
    if (!found.ok) return found as Result<null>;
    if (!found.value) return { ok: true, value: null };
    const status = found.value.member ? "member" : open ? "open" : "closed";
    const players = await eventPlayers(kind, eventId, me);
    return { ok: true, value: kind === "tourney"
      ? { ...base, status, players, tournament: found.value as InviteJoinView["tournament"] }
      : { ...base, status, players, league: found.value as InviteJoinView["league"] } };
  } catch (error) {
    console.error("inviteJoinView failed:", error instanceof Error ? error.message : error);
    return { ok: false, code: "failed" };
  }
}
