import { NextResponse } from "next/server";
import { countOneLessPlan } from "@/lib/platform/countingOneLess";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { settingsKeepFlow } from "@/lib/platform/tripFlow";
import { oddsSettingsChanged } from "@/lib/platform/predictRefreshRules";
import { refreshPredictOddsAfter } from "@/lib/platform/predictOddsServer";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { canEditTripSetup } from "@/lib/platform/golfTripCoOrganizersServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { fillRoundPars, forgetRoundParsAttempts } from "@/lib/platform/tripRoundParsServer";
import { setupForViewer, setupPlan, validSetup } from "@/lib/platform/savedTripSetup";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { teamIdentityLockError, teamsAreSaved } from "@/lib/platform/teamsSaved";
import { matchSelectionLockError } from "@/lib/platform/matchSelectionBoxes";
import { stablefordMixError } from "@/lib/platform/countingScores";
import { pushTeamRole, pushTeamRoleRemoved, pushTeamsChanged, pushTeamsSet } from "@/lib/notifications/eventPushes";
import { newCaptains, planTeamChange, removedCaptains, teamMap, withLockedTeams } from "@/lib/notifications/eventPushPlans";
import { signalsTrip } from "@/lib/platform/tripLiveSignal";
import { pushPinSettersPicked } from "@/lib/notifications/tripPushes";
import { competitionLockError } from "@/lib/platform/competitionLock";
import { setupDatabaseRefusal } from "@/lib/platform/setupSaveReply";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow, teeTimeChanges } from "@/lib/notifications/reminders";
import { followRoundGroups } from "@/lib/platform/tripRegroupServer";
import { tripSchedule } from "@/lib/platform/tripScheduleView";

async function savePUT(request: Request, { params }: { params: Promise<{ tripId: string }> }) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  // Organizer or co-organizer (owner 2026-12-16: co-organizers run the Golf Schedule too).
  if (!(await canEditTripSetup(tripId, view.viewer))) return NextResponse.json({ error: "Only the organizer or a co-organizer can change trip setup." }, { status: 403 });
  const text = await request.text();
  if (text.length > 300000) return NextResponse.json({ error: "Settings are too large." }, { status: 413 });
  let body;
  try { body = JSON.parse(text); } catch { return NextResponse.json({ error: "Invalid settings." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !validSetup(body.values) || !Number.isInteger(body.revision) || body.revision < 0 || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.writeId ?? "")) return NextResponse.json({ error: "Invalid settings." }, { status: 400 });
  // Owner rule 2026-12-16: no Stableford rounds while the trip adds strokes across rounds.
  const mix = stablefordMixError(body.values);
  if (mix) return NextResponse.json({ error: mix }, { status: 400 });
  const snapshot = await loadSavedTripSetup(view.trip);
  // Organizer-only settings a co-organizer's copy may not carry: always kept as saved.
  if (!view.viewer.isOrganizer) for (const key of ["pastTrips", "yardageCorrections"]) {
    const saved = (snapshot.values as Record<string, unknown> | undefined)?.[key];
    if (saved === undefined) delete body.values[key]; else body.values[key] = saved;
  }
  if (!snapshot.available) return NextResponse.json({ error: "Trip setup storage is not installed yet." }, { status: 503 });
  // The ladder (owner 2027-01-01, lib/platform/tripFlow.ts): starting and ending the trip comp, a day or a round has its
  // own server step that checks the order. An ordinary settings save can never flip those marks.
  if (!settingsKeepFlow((snapshot.values ?? {}) as Record<string, unknown>, body.values)) return NextResponse.json({ error: "Starting and ending the trip comp, a day or a round is done in Trip Control. Update the app if you don't see it.", code: "flow" }, { status: 409 });
  // Started match selections keep their rounds / method / type, and running ones lock the teams (checked against what's saved now).
  const locked = matchSelectionLockError((snapshot.values ?? {}) as Record<string, unknown>, body.values);
  if (locked) return NextResponse.json({ error: locked, code: "locked" }, { status: 409 });
  // The competition lock (Round Moments Step 5d): once a counting round is turned on, its type, teams, how it's won
  // and started rounds' formats can't change. Before golf_trip_round_moments.sql: nothing is turned on, nothing locks.
  const turned = await createSupabaseServiceRoleClient().from("golf_trip_rounds").select("round_number").eq("golf_trip_id", tripId).not("turned_on_at", "is", null);
  // A withdrawal that left a team short (owner 2027-01-02): a started Counting Scores round may drop to the count both
  // teams can still post ("count one less for both teams this round"), and only that.
  const shortened = Object.fromEntries(countOneLessPlan((snapshot.values ?? {}) as Record<string, unknown>, snapshot.basis, memberPlaceIds(view.trip.members),
    (view.trip.withdrawals ?? []).map((w) => w.profileId), 1).map((c) => [c.slotKey, c.to]));
  const compLocked = turned.error ? null : competitionLockError((snapshot.values ?? {}) as Record<string, unknown>, body.values, snapshot.basis,
    ((turned.data ?? []) as { round_number: number }[]).map((r) => r.round_number), shortened);
  if (compLocked) return NextResponse.json({ error: compLocked, code: "locked" }, { status: 409 });
  const identityLocked = teamIdentityLockError((snapshot.values ?? {}) as Record<string, unknown>, body.values);
  if (identityLocked) return NextResponse.json({ error: identityLocked, code: "locked" }, { status: 409 });
  const before = (snapshot.values ?? null) as Record<string, unknown> | null;
  const memberIds = view.trip.members.filter(member => member.invitationStatus === "accepted" && member.profileId).map(member => member.profileId!);
  body.values = withLockedTeams(before, body.values, memberIds);
  try {
    const plan = setupPlan(view.trip, snapshot.basis, body.values);
    const { data, error } = await createSupabaseServiceRoleClient().rpc("save_golf_trip_setup", {
      p_profile: view.viewer.profileId, p_trip: tripId, p_revision: body.revision, p_write: body.writeId, p_settings: body.values,
      p_basis: snapshot.basis, p_arrival: plan.arrival, p_departure: plan.departure, p_capacity: plan.capacity, p_rounds: plan.rounds,
    });
    if (error) { const refusal = setupDatabaseRefusal(error.code, error.message); return NextResponse.json(refusal.body, { status: refusal.status }); }
    // Owner rule 2026-12-24: a round's pars come from its course's scorecard by themselves. The course or tee of a round
    // may have just changed, so the server copies the pars now (it reads the settings just saved, not this request's copy).
    forgetRoundParsAttempts(tripId);
    await fillRoundPars(view.trip);
    // New pin setters hear it (owner 2026-12-30), as they do from the pop-up card.
    const hadPins = new Set(Array.isArray(before?.pinSetters) ? before.pinSetters as string[] : []);
    pushPinSettersPicked(tripId, (Array.isArray(body.values.pinSetters) ? body.values.pinSetters as string[] : []).filter((id) => !hadPins.has(id) && id !== view.viewer.profileId));
    notifyTeams(tripId, memberIds, before, body.values, view.viewer.profileId);
    void recordTeeChanges(tripId, before ?? {}, body.values, snapshot.basis).catch(() => undefined); // "Tee time changed" (Round Moments A5)
    // Owner 2026-12-31: a round whose groups just changed (how many, their sizes, who is in them): its playing groups,
    // when already made and not started, follow the new ones. Only those rounds are looked at.
    const regroup = roundsWithGroupChanges(before ?? {}, body.values, snapshot.basis);
    if (regroup.length && view.viewer.profileId) await followRoundGroups(view.viewer.profileId, view.trip, regroup);
    // Teams, formats, matches… changed: Predict's odds are worked out again (the member's own view of the trip, already loaded).
    if (oddsSettingsChanged(before, body.values)) refreshPredictOddsAfter(tripId, async () => view, true);
    return NextResponse.json({ ok: true, revision: data.revision });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid settings." }, { status: 400 }); }
}

/** The rounds whose groups changed in this save: the group count (tee times), sizes, placed players or matches. */
function roundsWithGroupChanges(before: Record<string, unknown>, after: Record<string, unknown>, basis: Parameters<typeof tripSchedule>[1]): number[] {
  const of = (values: Record<string, unknown>, key: string) => JSON.stringify([
    ((values.teeTimes as Record<string, unknown[]> | undefined)?.[key] ?? []).length,
    ...["groupSizes", "teePlayers", "teeMatches"].map((field) => (values[field] as Record<string, unknown> | undefined)?.[key] ?? null),
  ]);
  return tripSchedule(after, basis).slots.filter((slot) => of(before, slot.key) !== of(after, slot.key)).map((slot) => slot.number);
}

/** Locking the teams: the first time each player hears their team; after an unlock, the trip hears who moved (nothing if
 *  nobody did). "You're the captain" for a new captain of a locked team (owner 2026-12-06). */
function notifyTeams(tripId: string, memberIds: string[], before: Record<string, unknown> | null, after: Record<string, unknown>, actorId: string | null) {
  if (!teamsAreSaved(after)) return;
  if (!teamsAreSaved(before)) {
    const last = before?.lockedTeams as Record<string, number> | undefined;
    if (last && Object.keys(last).length) pushTeamsChanged(tripId, planTeamChange(last, teamMap(after, memberIds)), after, actorId ?? "");
    else pushTeamsSet(tripId, after, memberIds, newCaptains(before, after).map((c) => c.profileId));
  }
  for (const captain of newCaptains(before, after)) pushTeamRole(tripId, captain.profileId, captain.team, "captain", after);
  // Trip roles (owner 2026-12-17): a captain removed or replaced hears it.
  for (const captain of removedCaptains(before, after)) pushTeamRoleRemoved(tripId, captain.profileId, captain.team, "captain", after);
}

export async function GET(_request: Request, { params }: { params: Promise<{ tripId: string }> }) {
 const { tripId } = await params; const view = await getGolfTrip(tripId);
 if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
 return NextResponse.json(setupForViewer(await loadSavedTripSetup(view.trip), await canEditTripSetup(tripId, view.viewer)), { headers: { "Cache-Control": "no-store" } });
}

// Phones on the trip look again after a successful save (docs/architecture/scaling.md).
export const PUT = signalsTrip("trip", savePUT);

/**
 * "Tee time changed" (Round Moments A4 / A5): each tee time group changed for today / tomorrow is remembered (first old
 * time kept, newest time + edit time replaced) in golf_trip_tee_changes; the 5-minute timer announces it once the
 * organizer has stopped editing. Before golf_trip_tee_changes.sql is run: nothing.
 */
async function recordTeeChanges(tripId: string, before: Record<string, unknown>, after: Record<string, unknown>, basis: Parameters<typeof teeTimeChanges>[2]) {
  const db = createSupabaseServiceRoleClient();
  const trip = await db.from("golf_trips").select("time_zone").eq("id", tripId).maybeSingle();
  const zone = (trip.data as { time_zone: string | null } | null)?.time_zone;
  const today = localNow(isTimeZone(zone) ? zone : DEFAULT_TRIP_TIME_ZONE, new Date()).slice(0, 10);
  for (const change of teeTimeChanges(before, after, basis, today)) {
    const key = { golf_trip_id: tripId, slot_key: change.slotKey, group_index: change.group };
    const had = await db.from("golf_trip_tee_changes").select("old_time").match(key).maybeSingle();
    if (had.error) return;
    if (had.data) await db.from("golf_trip_tee_changes").update({ new_time: change.next, changed_at: new Date().toISOString() }).match(key);
    else await db.from("golf_trip_tee_changes").insert({ ...key, round_number: change.round, round_date: change.date, old_time: change.old, new_time: change.next });
  }
}

/** Room for the Predict odds refresh that runs after the reply. */
export const maxDuration = 120;
