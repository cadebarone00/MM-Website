import { sendScheduledPlayReminders } from "./scheduledPlayRemindersServer.ts";
import { refreshPlayIslands } from "./playIslandPushServer.ts";
import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { validSetup } from "@/lib/platform/savedTripSetup";
import { DEFAULT_TRIP_TIME_ZONE, dueDraft, dueMatchReminders, dueStartPrompts, dueTeeTimes, isTimeZone, localNow, myTripRounds, tripPlaceIds } from "./reminders.ts";
import { sendPush } from "./pushServer.ts";
import { selectionRoomTeams } from "@/lib/platform/matchSelectionSetup";
import { loadCoCaptains } from "@/lib/platform/golfTripCoCaptainsServer";
import { sendMoments } from "./tripPushes.ts";
import { sendAnnouncementPushes } from "@/lib/announcements/announcementsServer";
import { forgetOldIslandTokens, sendTripIslands, tripsWithOpenIslands } from "./islandPushServer.ts";
import { apnsReady } from "./apnsServer.ts";
import { sendCardReminders, sendLeagueTeeTimes } from "./cardRemindersServer.ts";
import { sendEngagementSummaries } from "@/lib/platform/liveRoundEngagementServer";

/**
 * The 5-minute timer's work (project_specs.md "Expo app Step 6", part 6c): for every trip that isn't over, what's due
 * now (lib/notifications/reminders.ts), each reminder claimed once in push_reminders_sent, then sent. Before
 * supabase/push_reminders.sql is run it answers "not_installed" and sends nothing.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
export type ReminderRun = { status: "ok"; trips: number; sent: number } | { status: "not_installed" } | { status: "failed" };

type TripRow = { id: string; name: string; time_zone: string | null };
type SetupRow = { golf_trip_id: string; settings: unknown; basis: { startDate?: string; rounds?: unknown[] } | null };
type MemberRow = { golf_trip_id: string; profile_id: string | null; invitation_status: string; role: string };

/** True only for the first caller: the reminder isn't in the sent list yet. */
async function claim(key: string): Promise<boolean> {
  const { error } = await db().from("push_reminders_sent").insert({ key });
  return !error;
}

/** Players in a group of this round that has already started; null when Start round isn't installed. */
async function startedPlayers(tripId: string, roundNumber: number): Promise<Set<string> | null> {
  const round = await db().from("golf_trip_rounds").select("id").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
  if (round.error) return null;
  if (!round.data) return new Set();
  const groups = await db().from("scoring_groups").select("id").eq("golf_trip_round_id", (round.data as { id: string }).id).not("started_at", "is", null);
  if (groups.error) return null;
  const ids = ((groups.data ?? []) as { id: string }[]).map((g) => g.id);
  if (!ids.length) return new Set();
  const players = await db().from("scoring_group_players").select("profile_id").in("group_id", ids);
  if (players.error) return null;
  return new Set(((players.data ?? []) as { profile_id: string }[]).map((p) => p.profile_id));
}

/** The golfer's reactions & comments summary: opens their own live round sheet. */
async function engagementPush(to: string, kind: "engagementSummary" | "engagementFinal", activity: string): Promise<number> {
  const result = await sendPush({ to: [to], kind, values: { Activity: activity, "Profile ID": to } });
  return result.status === "ok" ? result.sent : 0;
}

export async function runReminders(now = new Date()): Promise<ReminderRun> {
  const playSent = await sendScheduledPlayReminders(now).catch(error => { console.error("Scheduled Play reminders failed", error instanceof Error ? error.message : "unknown error"); return 0; });
  const yesterday = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10);
  const trips = await db().from("golf_trips").select("id, name, time_zone").gte("end_date", yesterday).limit(500);
  if (trips.error) return MISSING.has(trips.error.code ?? "") ? { status: "not_installed" } : { status: "failed" };
  const rows = (trips.data ?? []) as TripRow[];
  // No trips today: still the card reminders and league tee times (they aren't about trips).
  if (!rows.length) return { status: "ok", trips: 0, sent: playSent + await sendCardReminders(now).catch(() => 0) + await sendLeagueTeeTimes(now).catch(() => 0)
    + await sendEngagementSummaries(engagementPush, now).catch(() => 0) };
  const ids = rows.map((t) => t.id);
  const [setups, members] = await Promise.all([
    db().from("golf_trip_setup").select("golf_trip_id, settings, basis").in("golf_trip_id", ids),
    db().from("golf_trip_members").select("golf_trip_id, profile_id, invitation_status, role").in("golf_trip_id", ids).order("created_at"),
  ]);
  if (setups.error || members.error) return { status: "failed" };
  const setupOf = new Map(((setups.data ?? []) as SetupRow[]).map((s) => [s.golf_trip_id, s]));
  const memberRows = (members.data ?? []) as MemberRow[];

  let sent = 0;
  const golfToday: string[] = [];
  for (const trip of rows) {
    const setup = setupOf.get(trip.id);
    if (!setup || !validSetup(setup.settings) || !setup.basis?.startDate || !Array.isArray(setup.basis.rounds)) continue;
    const values = setup.settings as Record<string, unknown>;
    const nowLocal = localNow(isTimeZone(trip.time_zone) ? trip.time_zone : DEFAULT_TRIP_TIME_ZONE, now);
    const tripMembers = memberRows.filter((m) => m.golf_trip_id === trip.id);
    // Player numbers in the setup are places in this list (join order); only joined people get notifications.
    const placeIds = tripPlaceIds(tripMembers);
    const everyone = placeIds.filter((id): id is string => !!id);
    if (myTripRounds(values, setup.basis as never, placeIds, "").some((r) => r.date === nowLocal.slice(0, 10))) golfToday.push(trip.id);

    for (const tee of dueTeeTimes(trip.id, values, setup.basis as never, placeIds, nowLocal)) {
      if (!await claim(tee.key)) continue;
      const result = await sendPush({ to: tee.players, kind: "teeTime", values: { Round: tee.round, Course: tee.course, Time: tee.time, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
      if (result.status === "ok") sent += result.sent;
    }
    // Start round: "Tee time in 5 minutes" to the players of a group that hasn't started (spec "Start round").
    for (const due of dueStartPrompts(trip.id, values, setup.basis as never, placeIds, nowLocal)) {
      const started = await startedPlayers(trip.id, due.round);
      if (!started) break; // golf_trip_start_round.sql not run yet: no Start round, no prompt
      const players = due.players.filter((id) => !started.has(id));
      if (!players.length || !await claim(due.key)) continue;
      const result = await sendPush({ to: players, kind: "startRound", values: { Round: due.round, Course: due.course, Time: due.time, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
      if (result.status === "ok") sent += result.sent;
    }
    // Matches not picked (owner 2026-12-16): the captains, co-captains and organizer, the night before and 3 hours out.
    const matchReminders = dueMatchReminders(trip.id, values, setup.basis as never, nowLocal);
    if (matchReminders.length) {
      const captains = selectionRoomTeams(values, everyone).captains;
      const coCaptains = (await loadCoCaptains(trip.id).catch(() => null)) ?? [];
      const organizers = tripMembers.filter((m) => m.role === "organizer" && m.profile_id).map((m) => m.profile_id as string);
      const leaders = [...new Set([...captains, ...coCaptains.map((c) => c.profileId), ...organizers].filter((id): id is string => !!id && everyone.includes(id)))];
      for (const due of matchReminders) {
        if (!leaders.length || !await claim(due.key)) continue;
        const result = await sendPush({ to: leaders, kind: "matchesNotSet", values: { Round: String(due.round), Course: due.course, When: due.when, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    const draft = dueDraft(trip.id, values, nowLocal);
    if (draft && everyone.length && await claim(draft.key)) {
      const result = await sendPush({ to: everyone, kind: "draftStarting", values: { Trip: trip.name, Time: draft.time, "Trip ID": trip.id }, groupId: trip.id });
      if (result.status === "ok") sent += result.sent;
    }
  }
  // Live Activities (S4): pop-ups 60 min before tee, rounds that went over, anything a save missed.
  if (apnsReady()) {
    // Also any trip still showing one (a deleted round, a round left unsubmitted): it ends when there's nothing to show.
    const open = await tripsWithOpenIslands().catch(() => [] as string[]);
    for (const tripId of new Set([...golfToday, ...open])) sent += await sendTripIslands(tripId, now).catch(() => 0);
    await forgetOldIslandTokens(now).catch(() => undefined);
    sent += await refreshPlayIslands(now).catch(() => 0);
  }
  // Backup for big moments: any the score-save step missed (each moment is still sent only once).
  sent += await sendMoments().catch(() => 0);
  // "Submit your card" (30 min after a full card) and league tee times (owner 2026-12-06): Trips, Tourneys, Leagues, Play.
  sent += await sendCardReminders(now).catch(() => 0);
  sent += await sendLeagueTeeTimes(now).catch(() => 0);
  sent += await sendEngagementSummaries(engagementPush, now).catch(() => 0); // reactions & comments: bundled summaries (owner 2026-12-07)
  // Announcements with the push checkbox: their lock-screen push, once, when they start (Feature: Announcements).
  sent += await sendAnnouncementPushes(now.getTime()).catch(() => 0);
  await db().from("push_reminders_sent").delete().lt("sent_at", new Date(now.getTime() - 30 * 86_400_000).toISOString());
  return { status: "ok", trips: rows.length, sent };
}
