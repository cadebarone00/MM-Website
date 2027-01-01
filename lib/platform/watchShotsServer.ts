import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "./golfTripCreate";
import { parseHoleShots } from "./golfGps/shots/parse";
import { visibleShots, type LiveShots, type SavedShotHole } from "./liveShots";
import { WATCH_WAIT_MS } from "./shotMapApi";
import { tripSchedule } from "./tripScheduleView";
import { tripToday } from "./tripScoringServer";
import { tvHoles, tvRound, type TvRound } from "./tvRound";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { validTripPars } from "./tripRoundPars";
import { gpsRound } from "./tripGpsRounds";
import { COURSES_3D } from "./tripGpsServer";

/** Everyone watching one trip shares its answer for this long. */
const SHARED_MS = 5_000;
const shared = new Map<string, { at: number; load: Promise<LiveShots | null> }>();

/** The shots a watch code may show now; null = nothing to show (not a trip, GPS Scoring off, no 3D course, SQL not run). */
export async function loadWatchShots(code: string): Promise<LiveShots | null | "missing"> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("find_watch_code", { p_code: code });
  const found = data as { kind: string; id: string; organizer: string | null } | null;
  if (error || !found?.organizer) return "missing";
  if (found.kind !== "trip") return null;
  const now = Date.now();
  for (const [old, entry] of shared) if (now - entry.at >= SHARED_MS) shared.delete(old);
  const kept = shared.get(found.id);
  if (kept) return kept.load;
  const load = tripShots(found.id, found.organizer).catch((e) => { console.error("watch shots failed:", e instanceof Error ? e.message : e); return null; });
  shared.set(found.id, { at: now, load });
  return load;
}

/** The trip round the TV is on: the latest one started, or a GPS round still to tee off (today's, or the trip's first). Null = no GPS round. */
async function roundNow(tripId: string, organizer: string) {
  const db = createSupabaseServiceRoleClient();
  // Cheapest question first: most trips have GPS Scoring off.
  const on = await db.from("golf_trip_setup").select("golf_trip_id").eq("golf_trip_id", tripId).eq("settings->>gpsScoring", "true").maybeSingle();
  if (on.error || !on.data) return null;
  const { data: trip, error } = await db.rpc("get_golf_trip", { p_profile: organizer, p_trip: tripId });
  if (error || !trip) return null;
  const saved = trip as SavedGolfTrip;
  const [setup, rounds, groups, today] = await Promise.all([
    loadSavedTripSetup(saved),
    db.from("golf_trip_rounds").select("id, round_number, momentum_pars").eq("golf_trip_id", tripId).order("round_number"),
    db.from("scoring_groups").select("golf_trip_round_id, assignments_locked_at, started_at").eq("golf_trip_id", tripId),
    tripToday(tripId),
  ]);
  if (rounds.error || groups.error) return null;
  const started = new Set((groups.data as { golf_trip_round_id: string; assignments_locked_at: string | null; started_at: string | null }[]).filter((g) => g.assignments_locked_at || g.started_at).map((g) => g.golf_trip_round_id));
  const dates = new Map(tripSchedule(setup.values, setup.basis).slots.map((slot) => [slot.number, slot.date]));
  const list = (rounds.data as { id: string; round_number: number; momentum_pars: unknown }[]).map((r) => ({ id: r.id, number: r.round_number, pars: r.momentum_pars, started: started.has(r.id), date: dates.get(r.round_number) ?? null }));
  const picked = tvRound(list, today), gps = picked && gpsRound(setup.values, setup.basis, COURSES_3D, picked.round.number);
  if (!picked || !gps) return null;
  // The same stand-ins as the watch page (spectatorTrip): accepted players in join order, "p1", "p2"…
  const accepted = saved.members.filter((m) => m.invitationStatus === "accepted" && m.profileId);
  const who = (id: string) => {
    const index = accepted.findIndex((m) => m.profileId === id);
    return index < 0 ? null : { player: `p${index + 1}`, name: accepted[index].displayName };
  };
  return { id: picked.round.id, folder: gps.folder, before: picked.before, pars: validTripPars(picked.round.pars) ? picked.round.pars : null, who };
}

async function tripShots(tripId: string, organizer: string): Promise<LiveShots | null> {
  const round = await roundNow(tripId, organizer);
  if (!round) return null;
  if (round.before) return { course: round.folder, holding: false, holes: [] };
  if (!round.pars) return null;
  const recent = await createSupabaseServiceRoleClient().rpc("trip_round_recent_shots", { p_round: round.id });
  if (recent.error) return null;
  const rows = ((recent.data ?? []) as { profile_id: string; hole: number; shots: unknown; ages: number[] }[]).flatMap((row): SavedShotHole[] => {
    const hole = parseHoleShots(row.shots);
    return hole && hole.hole === row.hole ? [{ profileId: row.profile_id, hole, ages: row.ages ?? [] }] : [];
  });
  return visibleShots(rows, round.folder, round.pars, round.who);
}

const ROUND_MS = 30_000;
const sharedRounds = new Map<string, { at: number; load: Promise<TvRound | null> }>();
/** The round's finished holes for the TV's stats and replays, once each is past its wait. Null = nothing (as loadWatchShots). */
export async function loadWatchRound(code: string): Promise<TvRound | null | "missing"> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("find_watch_code", { p_code: code });
  const found = data as { kind: string; id: string; organizer: string | null } | null;
  if (error || !found?.organizer) return "missing";
  if (found.kind !== "trip") return null;
  const now = Date.now();
  for (const [old, entry] of sharedRounds) if (now - entry.at >= ROUND_MS) sharedRounds.delete(old);
  const kept = sharedRounds.get(found.id);
  if (kept) return kept.load;
  const load = tripRound(found.id, found.organizer).catch((e) => { console.error("watch round failed:", e instanceof Error ? e.message : e); return null; });
  sharedRounds.set(found.id, { at: now, load });
  return load;
}
async function tripRound(tripId: string, organizer: string): Promise<TvRound | null> {
  const round = await roundNow(tripId, organizer);
  if (!round) return null;
  if (round.before || !round.pars) return { course: round.folder, stage: round.before ? "before" : "on", holes: [] };
  const { data, error } = await createSupabaseServiceRoleClient().from("round_hole_shots").select("profile_id, hole, shots, updated_at").eq("scope", "trip").eq("round_id", round.id);
  if (error) return null;
  const rows = (data as { profile_id: string; hole: number; shots: unknown; updated_at: string }[]).map((r) => ({ who: round.who(r.profile_id), row: { hole: r.hole, shots: r.shots, updatedAt: r.updated_at } }));
  return { course: round.folder, stage: "on", holes: tvHoles(rows, round.pars, Date.now() - WATCH_WAIT_MS) };
}
