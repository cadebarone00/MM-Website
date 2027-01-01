import { sendScheduledPlayReminders } from "./scheduledPlayRemindersServer.ts";
import { refreshPlayIslands } from "./playIslandPushServer.ts";
import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { validSetup } from "@/lib/platform/savedTripSetup";
import { DEFAULT_TRIP_TIME_ZONE, dueDraft, dueGroupWaiting, dueQuiet, dueTripDayReminder, roundTeeGroups, teeChangeDue, type QuietRound, dueMatchReminders, dueNightBefore, dueSetupChecks, netRoundsToCheck, setupGapsText, dueStartPrompts, dueTeeTimes, isTimeZone, localNow, myTripRounds, tripPlaceIds } from "./reminders.ts";
import { catalogEntry } from "./catalog.ts";
import { pinSetterWarning } from "@/lib/platform/tripGpsRounds";
import { COURSES_3D } from "@/lib/platform/tripGpsServer";
import { dueFinishReminders } from "./finishRound.ts";
import { dueDayReminders } from "./dayReminders.ts";
import { roundStamped } from "@/lib/platform/roundState/finished";
import { tripRoundCourses } from "@/lib/platform/boardTripNetServer";
import { netSetupGaps } from "@/lib/platform/roundInputs/roundInputs";
import { sendPush } from "./pushServer.ts";
import { selectionRoomTeams } from "@/lib/platform/matchSelectionSetup";
import { loadCoCaptains } from "@/lib/platform/golfTripCoCaptainsServer";
import { sendMoments } from "./tripPushes.ts";
import { sendAnnouncementPushes } from "@/lib/announcements/announcementsServer";
import { forgetOldIslandTokens, sendTripIslands, tripsWithOpenIslands } from "./islandPushServer.ts";
import { apnsReady } from "./apnsServer.ts";
import { sendCardReminders, sendLeagueTeeTimes } from "./cardRemindersServer.ts";
import { sendEngagementSummaries } from "@/lib/platform/liveRoundEngagementServer";
import { sendAgainstSummaries } from "./predictAgainstServer.ts";

/**
 * The 5-minute timer's work (project_specs.md "Expo app Step 6", part 6c): for every trip that isn't over, what's due
 * now (lib/notifications/reminders.ts), each reminder claimed once in push_reminders_sent, then sent. Before
 * supabase/push_reminders.sql is run it answers "not_installed" and sends nothing.
 */
const db = () => createSupabaseServiceRoleClient();
const MISSING = new Set(["42P01", "PGRST205", "42703", "PGRST204"]);
/** The trip's organizer and co-organizers (who hear "Round not set up"). */
async function tripLeads(tripId: string): Promise<string[]> {
  const coOrganizers = await db().from("golf_trip_co_organizers").select("member_id").eq("golf_trip_id", tripId);
  const coIds = new Set(((coOrganizers.data ?? []) as { member_id: string }[]).map((c) => c.member_id));
  const memberRows = await db().from("golf_trip_members").select("id, profile_id, role").eq("golf_trip_id", tripId);
  return ((memberRows.data ?? []) as { id: string; profile_id: string | null; role: string }[])
    .filter((m) => m.profile_id && (m.role === "organizer" || coIds.has(m.id))).map((m) => m.profile_id as string);
}

export type ReminderRun = { status: "ok"; trips: number; sent: number } | { status: "not_installed" } | { status: "failed" };

type TripRow = { id: string; name: string; time_zone: string | null };
type SetupRow = { golf_trip_id: string; settings: unknown; basis: { startDate?: string; rounds?: unknown[] } | null };
type MemberRow = { golf_trip_id: string; profile_id: string | null; invitation_status: string; role: string };

/** True only for the first caller: the reminder isn't in the sent list yet. */
async function claim(key: string): Promise<boolean> {
  const { error } = await db().from("push_reminders_sent").insert({ key });
  return !error;
}

/**
 * Players who have started this round: everyone in a group that counts as started, plus (golf_trip_round_moments.sql)
 * anyone who pressed Start themselves. Null when Start round isn't installed.
 */
async function startedPlayers(tripId: string, roundNumber: number): Promise<Set<string> | null> {
  const round = await db().from("golf_trip_rounds").select("id").eq("golf_trip_id", tripId).eq("round_number", roundNumber).maybeSingle();
  if (round.error) return null;
  if (!round.data) return new Set();
  const groups = await db().from("scoring_groups").select("id, started_at").eq("golf_trip_round_id", (round.data as { id: string }).id);
  if (groups.error) return null;
  const rows = (groups.data ?? []) as { id: string; started_at: string | null }[];
  if (!rows.length) return new Set();
  const players = await db().from("scoring_group_players").select("group_id, profile_id, started_at").in("group_id", rows.map((g) => g.id));
  const list = players.error
    ? (await db().from("scoring_group_players").select("group_id, profile_id").in("group_id", rows.map((g) => g.id))).data ?? [] // before round moments
    : players.data ?? [];
  const groupOn = new Set(rows.filter((g) => g.started_at).map((g) => g.id));
  return new Set((list as { group_id: string; profile_id: string; started_at?: string | null }[]).filter((p) => groupOn.has(p.group_id) || p.started_at).map((p) => p.profile_id));
}

/**
 * Today's turned-on rounds for the gone-quiet check (Round Moments Step 5a): each group's start, last score and cards,
 * plus the round's delay state. Before golf_trip_round_moments / golf_trip_round_delays are run: nothing (no checks).
 */
async function quietRounds(tripId: string, today: string): Promise<QuietRound[]> {
  const rounds = await db().from("golf_trip_rounds").select("id, round_number, turned_on_at").eq("golf_trip_id", tripId).eq("play_date", today).not("turned_on_at", "is", null);
  if (rounds.error || !rounds.data?.length) return [];
  const delays = await db().from("golf_trip_round_delays").select("round_number, ended_at").eq("golf_trip_id", tripId);
  if (delays.error) return [];
  const out: QuietRound[] = [];
  for (const r of rounds.data as { id: string; round_number: number; turned_on_at: string }[]) {
    const groups = await db().from("scoring_groups").select("id, started_at").eq("golf_trip_round_id", r.id);
    const rows = (groups.data ?? []) as { id: string; started_at: string | null }[];
    if (groups.error || !rows.length) continue;
    const ids = rows.map((g) => g.id);
    const [players, entries] = await Promise.all([
      db().from("scoring_group_players").select("group_id, profile_id, submitted_at").in("group_id", ids),
      db().from("hole_score_entries").select("group_id, updated_at").in("group_id", ids).order("updated_at", { ascending: false }).limit(500),
    ]);
    if (players.error || entries.error) continue;
    const lastOf = new Map<string, string>();
    for (const e of (entries.data ?? []) as { group_id: string; updated_at: string }[]) if (!lastOf.has(e.group_id)) lastOf.set(e.group_id, e.updated_at);
    const mine = ((delays.data ?? []) as { round_number: number; ended_at: string | null }[]).filter((d) => d.round_number === r.round_number);
    out.push({ tripId, round: r.round_number, turnedOnAt: r.turned_on_at, delayOn: mine.some((d) => !d.ended_at),
      lastResumeAt: mine.map((d) => d.ended_at).filter((t): t is string => !!t).sort().pop() ?? null,
      groups: rows.map((g) => ({ id: g.id, startedAt: g.started_at, lastScoreAt: lastOf.get(g.id) ?? null,
        players: ((players.data ?? []) as { group_id: string; profile_id: string; submitted_at: string | null }[]).filter((p) => p.group_id === g.id).map((p) => ({ profileId: p.profile_id, submittedAt: p.submitted_at })) })) });
  }
  return out;
}

/** Today's rounds' groups with each player's submit time (Round Moments Step 4: "your group is waiting on you"). */
async function todaysGroups(tripId: string, today: string) {
  const rounds = await db().from("golf_trip_rounds").select("id, round_number").eq("golf_trip_id", tripId).eq("play_date", today);
  if (rounds.error || !rounds.data?.length) return [];
  const numberOf = new Map((rounds.data as { id: string; round_number: number }[]).map((r) => [r.id, r.round_number]));
  const groups = await db().from("scoring_groups").select("id, golf_trip_round_id").in("golf_trip_round_id", [...numberOf.keys()]);
  if (groups.error || !groups.data?.length) return [];
  const players = await db().from("scoring_group_players").select("group_id, profile_id, submitted_at").in("group_id", (groups.data as { id: string }[]).map((g) => g.id));
  if (players.error) return [];
  const rows = (players.data ?? []) as { group_id: string; profile_id: string; submitted_at: string | null }[];
  return (groups.data as { id: string; golf_trip_round_id: string }[]).map((g) => ({ id: g.id, round: numberOf.get(g.golf_trip_round_id) ?? 0,
    players: rows.filter((p) => p.group_id === g.id).map((p) => ({ profileId: p.profile_id, submittedAt: p.submitted_at })) }));
}

/** The golfer's reactions & comments summary: opens their own live round sheet. */
async function engagementPush(to: string, kind: "engagementSummary" | "engagementFinal" | "engagementLater", activity: string): Promise<number> {
  if (!catalogEntry(kind).approved) return 0; // the "later" wording waits for the owner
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
    + await sendEngagementSummaries(engagementPush, now).catch(() => 0) + await sendAgainstSummaries(now).catch(() => 0) };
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
      // Early start (owner 2026-12-16): no "tees off in 30" to someone who already pressed Start.
      const started = await startedPlayers(trip.id, tee.round);
      const players = started ? tee.players.filter((id) => !started.has(id)) : tee.players;
      if (!players.length || !await claim(tee.key)) continue;
      const result = await sendPush({ to: players, kind: "teeTime", values: { Round: tee.round, Course: tee.course, Time: tee.time, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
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
    // Not set up right (owner 2026-12-21), worked out first: the night before, "Matches not picked" folds into it for the
    // organizers it goes to (owner 2026-12-24: one 6 PM message, not two).
    // Net rounds also say when a player has no handicap or the course has no hole handicaps (owner 2026-12-30). Looked up
    // only for a net round inside its check window, so gross trips and quiet hours cost nothing.
    const netGaps: Record<number, string[]> = {};
    const netRounds = catalogEntry("setupCheck").approved ? netRoundsToCheck(values, setup.basis as never, nowLocal) : [];
    if (netRounds.length) {
      const asTrip = { trip: { id: trip.id }, rounds: setup.basis.rounds, members: tripMembers.map((m) => ({ profileId: m.profile_id, role: m.role, invitationStatus: m.invitation_status })) } as never;
      const courses = await tripRoundCourses(asTrip, nowLocal.slice(0, 10), []).catch(() => null);
      for (const round of netRounds) { const found = courses?.get(round); if (found) netGaps[round] = netSetupGaps(found.course, everyone, found.handicapById); }
    }
    const setupDue = catalogEntry("setupCheck").approved ? dueSetupChecks(trip.id, values, setup.basis as never, placeIds, nowLocal, netGaps) : [];
    const setupTonight = new Set(setupDue.filter((c) => c.when === "tomorrow").map((c) => c.round));
    const foldedMatches = new Set<number>();
    // Matches not picked (owner 2026-12-16): the captains, co-captains and organizer, the night before and 3 hours out.
    const matchReminders = dueMatchReminders(trip.id, values, setup.basis as never, nowLocal);
    if (matchReminders.length) {
      const captains = selectionRoomTeams(values, everyone).captains;
      const coCaptains = (await loadCoCaptains(trip.id).catch(() => null)) ?? [];
      const organizers = tripMembers.filter((m) => m.role === "organizer" && m.profile_id).map((m) => m.profile_id as string);
      const leaders = [...new Set([...captains, ...coCaptains.map((c) => c.profileId), ...organizers].filter((id): id is string => !!id && everyone.includes(id)))];
      const setupLeads = setupTonight.size ? await tripLeads(trip.id) : [];
      for (const due of matchReminders) {
        const folded = due.when === "tomorrow" && setupTonight.has(due.round);
        if (folded) foldedMatches.add(due.round);
        const to = folded ? leaders.filter((id) => !setupLeads.includes(id)) : leaders;
        if (!await claim(due.key) || !to.length) continue;
        const result = await sendPush({ to, kind: "matchesNotSet", values: { Round: String(due.round), Course: due.course, When: due.when, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    // Round Moments Step 4 (sent only once the owner approves the wording): the night before, and "your group is waiting".
    if (catalogEntry("nightBefore").approved) {
      for (const night of dueNightBefore(trip.id, values, setup.basis as never, placeIds, nowLocal)) {
        if (!await claim(night.key)) continue;
        const result = await sendPush({ to: night.players, kind: "nightBefore", values: { Round: night.round, Course: night.course, Time: night.time, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    if (catalogEntry("groupWaiting").approved && myTripRounds(values, setup.basis as never, placeIds, "").some((r) => r.date === nowLocal.slice(0, 10))) {
      for (const due of dueGroupWaiting(await todaysGroups(trip.id, nowLocal.slice(0, 10)), now)) {
        if (!await claim(due.key)) continue;
        const result = await sendPush({ to: [due.profileId], kind: "groupWaiting", values: { Round: due.round, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    // Finish Round (owner 2026-12-31): every card of one of today's rounds has been in for 30 minutes and the organizer
    // still hasn't finished the round: they and the co-organizers are reminded once.
    if (catalogEntry("finishRoundReminder").approved && myTripRounds(values, setup.basis as never, placeIds, "").some((r) => r.date === nowLocal.slice(0, 10))) {
      const stamped = (round: number) => { try { return roundStamped(values, setup.basis as never, round); } catch { return true; } };
      for (const round of dueFinishReminders(await todaysGroups(trip.id, nowLocal.slice(0, 10)), stamped, now)) {
        if (!await claim(`finish-remind:${trip.id}:${round}`)) continue;
        const leads = await tripLeads(trip.id);
        if (!leads.length) continue;
        const result = await sendPush({ to: leads, kind: "finishRoundReminder", values: { Round: round, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    // Start Day / End Day (owner 2027-01-01): the trip is run by hand, so the organizer and co-organizers get one nudge
    // each when a golf day is not started, or a day with every round ended is still open.
    for (const due of dueDayReminders(trip.id, values, setup.basis as never, nowLocal)) {
      if (!catalogEntry(due.kind).approved || !await claim(due.key)) continue;
      const leads = await tripLeads(trip.id);
      if (!leads.length) continue;
      const result = await sendPush({ to: leads, kind: due.kind, values: { Day: due.day, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
      if (result.status === "ok") sent += result.sent;
    }
    // Gone quiet (Step 5a, sent only once the owner approves the wording): organizers, or one quiet group.
    if ((catalogEntry("roundQuiet").approved || catalogEntry("groupQuiet").approved) && myTripRounds(values, setup.basis as never, placeIds, "").some((r) => r.date === nowLocal.slice(0, 10))) {
      const coOrganizers = await db().from("golf_trip_co_organizers").select("member_id").eq("golf_trip_id", trip.id);
      const coIds = new Set(((coOrganizers.data ?? []) as { member_id: string }[]).map((c) => c.member_id));
      const memberIds = await db().from("golf_trip_members").select("id, profile_id, role").eq("golf_trip_id", trip.id);
      const organizers = ((memberIds.data ?? []) as { id: string; profile_id: string | null; role: string }[])
        .filter((m) => m.profile_id && (m.role === "organizer" || coIds.has(m.id))).map((m) => m.profile_id as string);
      for (const round of await quietRounds(trip.id, nowLocal.slice(0, 10))) {
        const due = dueQuiet(round, now);
        if (due.round && catalogEntry("roundQuiet").approved && organizers.length && await claim(due.round.key)) {
          const result = await sendPush({ to: organizers, kind: "roundQuiet", values: { Round: round.round, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
          if (result.status === "ok") sent += result.sent;
        }
        for (const group of due.groups) {
          if (!catalogEntry("groupQuiet").approved || !group.players.length || !await claim(group.key)) continue;
          const result = await sendPush({ to: group.players, kind: "groupQuiet", values: { Round: round.round, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
          if (result.status === "ok") sent += result.sent;
        }
      }
    }
    // Tee time changed (A4 / A5): once the organizer stopped editing for 5 minutes, the changed group hears it once.
    if (catalogEntry("teeTimeChanged").approved) {
      const changes = await db().from("golf_trip_tee_changes").select("slot_key, group_index, round_number, round_date, old_time, new_time, changed_at").eq("golf_trip_id", trip.id);
      for (const row of ((changes.error ? [] : changes.data) ?? []) as { slot_key: string; group_index: number; round_number: number; round_date: string; old_time: string | null; new_time: string | null; changed_at: string }[]) {
        const due = teeChangeDue(row, now, nowLocal.slice(0, 10));
        if (due === "wait") continue;
        await db().from("golf_trip_tee_changes").delete().match({ golf_trip_id: trip.id, slot_key: row.slot_key, group_index: row.group_index }).eq("changed_at", row.changed_at);
        if (due === "drop") continue;
        const players = roundTeeGroups(values, setup.basis as never, placeIds, row.round_number)[row.group_index]?.players ?? [];
        const clock = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")}`; };
        const course = myTripRounds(values, setup.basis as never, placeIds, "").find((r) => r.number === row.round_number)?.course ?? "the course";
        if (players.length) {
          const result = await sendPush({ to: players, kind: "teeTimeChanged", values: { Round: row.round_number, Time: clock(row.new_time!), "Old Time": clock(row.old_time!), Course: course, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
          if (result.status === "ok") sent += result.sent;
        }
      }
    }
    // Not set up right (owner 2026-12-21): the night before and ~1 hour before the first tee time, organizers + co-organizers.
    if (setupDue.length) {
      const leads = await tripLeads(trip.id);
      for (const check of setupDue) {
        if (!leads.length || !await claim(check.key)) continue;
        const gaps = check.when === "tomorrow" && foldedMatches.has(check.round) ? [...check.gaps, "matches not picked"] : check.gaps;
        const result = await sendPush({ to: leads, kind: "setupCheck", values: { Round: check.round, Missing: setupGapsText(gaps), Count: gaps.length, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    // No pin setters (owner 2026-12-30): an hour before a GPS round's first tee time, organizers + co-organizers + captains.
    const pins = catalogEntry("pinSettersMissing").approved ? pinSetterWarning(trip.id, values, setup.basis as never, COURSES_3D, nowLocal) : null;
    if (pins && await claim(pins.key)) {
      const captains = Object.values((values.draftCaptains ?? {}) as Record<string, string>).filter((id) => everyone.includes(id));
      const to = [...new Set([...await tripLeads(trip.id), ...captains])];
      if (to.length) {
        const result = await sendPush({ to, kind: "pinSettersMissing", values: { Round: pins.round, Time: pins.time, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    // Open spots (E8, organizer) and invites not joined yet (E7): 9 AM the day before the first round and each round day.
    const openDue = catalogEntry("openSpots").approved ? dueTripDayReminder("open", trip.id, values, setup.basis as never, nowLocal) : null;
    const total = Number(values.playerTotal);
    const filled = tripMembers.filter((m) => m.role === "organizer" || m.invitation_status === "accepted").length;
    if (openDue && Number.isInteger(total) && total > filled && await claim(openDue.key)) {
      const organizers = tripMembers.filter((m) => m.role === "organizer" && m.profile_id).map((m) => m.profile_id as string);
      if (organizers.length) {
        const result = await sendPush({ to: organizers, kind: "openSpots", values: { Count: total - filled, Trip: trip.name, "Trip ID": trip.id }, groupId: trip.id });
        if (result.status === "ok") sent += result.sent;
      }
    }
    const inviteDue = catalogEntry("inviteNotJoined").approved ? dueTripDayReminder("invite", trip.id, values, setup.basis as never, nowLocal) : null;
    const waitingInvites = tripMembers.filter((m) => m.invitation_status === "pending" && m.profile_id).map((m) => m.profile_id as string);
    if (inviteDue && waitingInvites.length && await claim(inviteDue.key)) {
      const result = await sendPush({ to: waitingInvites, kind: "inviteNotJoined", values: { Trip: trip.name, "Trip ID": trip.id } });
      if (result.status === "ok") sent += result.sent;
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
  sent += await sendAgainstSummaries(now).catch(() => 0); // Predict: grouped Bets Against You, 15-minute windows (owner 2026-12-21)
  // Announcements with the push checkbox: their lock-screen push, once, when they start (Feature: Announcements).
  sent += await sendAnnouncementPushes(now.getTime()).catch(() => 0);
  await db().from("push_reminders_sent").delete().lt("sent_at", new Date(now.getTime() - 30 * 86_400_000).toISOString());
  return { status: "ok", trips: rows.length, sent };
}
