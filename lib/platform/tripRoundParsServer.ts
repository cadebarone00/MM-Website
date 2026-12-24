import { GolfProviderError } from "./golfGps/providers/GolfCourseProvider";
import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { createGolfCourseApiProvider } from "./golfGps/providers/golfCourseApi/provider";
import { findLibraryCourse } from "./golfGps/repository/courseLibrarySearch";
import { libraryIdFromRef } from "./golfGps/courseRefs";
import type { SavedGolfTrip } from "./golfTripCreate";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import type { SetupBasis, SetupValues } from "./savedTripSetup";
import { coursePars, roundCoursePick, roundParsOutOfDate, type CourseParsResult, type RoundTeeChoice } from "./tripRoundPars";

/**
 * H5C Part 1 — a trip round's pars on the server (supabase/golf_trip_round_pars.sql). Callers load the trip through
 * getGolfTrip first and pass only an organizer's profile for writes; the database checks the organizer again.
 */

export type RoundCourseLoad =
  | { status: "no-course" }
  | { status: "not-found" | "unavailable" | "no-scorecard" | "tee-par"; ref: string; name: string; tee: string | null }
  | { status: "ok"; ref: string; name: string; tee: string | null; pars: number[]; rating: number | null; slope: number | null };

/** The round's course + tee from Trip Settings, and its pars through scoringCourse() (course library first, then GolfCourseAPI). */
export async function loadRoundCoursePars(trip: SavedGolfTrip, roundNumber: number): Promise<RoundCourseLoad> {
  const setup = await loadSavedTripSetup(trip);
  return loadPickPars(roundCoursePick(setup.basis, setup.values, roundNumber));
}

/** A picked course + tees → its pars (course library first, then GolfCourseAPI). */
async function loadPickPars(pick: { ref: string; name: string; tees: RoundTeeChoice | null } | null): Promise<RoundCourseLoad> {
  if (!pick) return { status: "no-course" };
  const teeName = pick.tees?.tee ?? null;
  try {
    let course = null;
    try { course = (await findLibraryCourse(pick.ref))?.course ?? null; } catch { /* library not set up: use the provider */ }
    if (!course && !libraryIdFromRef(pick.ref)) course = (await createGolfCourseApiProvider().getCourseDetail(pick.ref))?.course ?? null;
    if (!course) return { status: "not-found", ref: pick.ref, name: pick.name, tee: teeName };
    const result: CourseParsResult = coursePars(pick.ref, course, pick.tees);
    return result.ok ? { status: "ok", ref: pick.ref, name: pick.name, tee: result.tee, pars: result.pars, rating: result.rating, slope: result.slope }
      : { status: result.reason, ref: pick.ref, name: pick.name, tee: teeName };
  } catch (error) {
    // Not a GolfCourseAPI id (e.g. a ref saved in Trip Settings from the old course source): that course can't be found.
    if (error instanceof GolfProviderError && error.kind === "bad_request") return { status: "not-found", ref: pick.ref, name: pick.name, tee: teeName };
    console.error("Round course pars failed:", error instanceof Error ? error.message : error);
    return { status: "unavailable", ref: pick.ref, name: pick.name, tee: teeName };
  }
}

/**
 * Owner rule 2026-12-24: nobody "saves pars". Whenever a round has a course, its pars are copied from that course's
 * scorecard here, by the server, with no step for anyone to do. Called after every Trip Settings save (the course or tee
 * may have changed) and, as a repair for rounds set up before this rule, when a round with no pars is read.
 *
 * `rounds` = only these round numbers (default: every round). Returns the round numbers that were filled.
 * A round that already has a score keeps its pars (the database refuses the change), and a course typed by hand has no
 * scorecard to read, so its typed pars stay. Never throws: a round it can't fill is simply left as it was.
 */
export async function fillRoundPars(trip: SavedGolfTrip, rounds?: number[]): Promise<number[]> {
  const tripId = trip.trip.id;
  const filled: number[] = [];
  try {
    // The copy is written in the organizer's name: the database only takes pars from someone who runs the trip.
    const organizer = trip.members.find((m) => m.role === "organizer" && m.profileId)?.profileId;
    if (!organizer) return filled;
    const db = createSupabaseServiceRoleClient();
    const [setup, saved] = await Promise.all([
      loadSavedTripSetup(trip),
      db.from("golf_trip_rounds").select("round_number, momentum_pars, par_course_ref, par_tee").eq("golf_trip_id", tripId),
    ]);
    if (!setup.available || saved.error) return filled; // setup storage or golf_trip_round_pars.sql not installed
    const rows = (saved.data ?? []) as { round_number: number; momentum_pars: number[] | null; par_course_ref: string | null; par_tee: string | null }[];
    await Promise.all(rows.filter((row) => !rounds || rounds.includes(row.round_number)).map(async (row) => {
      const pick = roundCoursePick(setup.basis as SetupBasis, setup.values as SetupValues, row.round_number);
      if (!roundParsOutOfDate({ hasPars: !!row.momentum_pars, courseRef: row.par_course_ref, tee: row.par_tee }, pick)) return;
      // The same course + tee that couldn't be filled a moment ago (no scorecard on file, or the round has scores): not again yet.
      const attempt = `${tripId}:${row.round_number}:${pick!.ref}:${JSON.stringify(pick!.tees)}`;
      if ((notFilled.get(attempt) ?? 0) > Date.now()) return;
      const course = await loadPickPars(pick);
      const ok = course.status === "ok" && await confirmRoundPars(organizer, tripId, row.round_number, course.pars, "course",
        { ref: course.ref, name: course.name, tee: course.tee, rating: course.rating, slope: course.slope }) === true;
      if (ok) { filled.push(row.round_number); notFilled.delete(attempt); }
      else { if (notFilled.size > 2000) notFilled.clear(); notFilled.set(attempt, Date.now() + RETRY_AFTER_MS); }
    }));
  } catch (error) {
    console.error("Filling round pars failed:", error instanceof Error ? error.message : error);
  }
  return filled;
}
/** Attempts that didn't fill (kept in this server's memory only): the same course + tee is not looked up again for a while. */
const notFilled = new Map<string, number>();
const RETRY_AFTER_MS = 10 * 60_000;

/**
 * The repair for a round that is read and has no pars (set up before the rule above, or its course lookup failed then):
 * fill it now. True = it was filled, so the caller reads the round again. A round with no course, or one that was just
 * tried, costs nothing more than a memory check after the first look.
 */
export async function fillMissingRoundPars(trip: SavedGolfTrip, round: { roundNumber: number; pars?: unknown; entries: unknown[] }): Promise<boolean> {
  // undefined = the database has no pars column yet; scores in = the pars are locked.
  if (round.pars !== null || round.entries.length) return false;
  const key = `${trip.trip.id}:${round.roundNumber}`;
  if ((notRepaired.get(key) ?? 0) > Date.now()) return false;
  const ok = (await fillRoundPars(trip, [round.roundNumber])).includes(round.roundNumber);
  if (!ok) { if (notRepaired.size > 2000) notRepaired.clear(); notRepaired.set(key, Date.now() + RETRY_AFTER_MS); }
  return ok;
}
const notRepaired = new Map<string, number>();
/** Trip Settings was just saved: a round's course may be new, so the next read looks again straight away. */
export function forgetRoundParsAttempts(tripId: string): void {
  for (const key of notRepaired.keys()) if (key.startsWith(`${tripId}:`)) notRepaired.delete(key);
}

/**
 * Organizer saves the round's pars. False = refused (not organizer, bad pars, or the round already has a score).
 * Course pars from one tee also save that tee's rating + slope (supabase/rounds_everywhere.sql), so trip rounds can count
 * toward handicap; without that file the pars still save.
 */
export async function confirmRoundPars(profileId: string, tripId: string, roundNumber: number, pars: number[],
  source: "course" | "manual", course: { ref: string | null; name: string | null; tee: string | null; rating?: number | null; slope?: number | null }): Promise<boolean | "failed"> {
  const db = createSupabaseServiceRoleClient();
  const { data, error } = await db.rpc("confirm_trip_round_pars", {
    p_profile: profileId, p_trip: tripId, p_round: roundNumber, p_pars: pars, p_source: source,
    p_course_ref: course.ref, p_course_name: course.name, p_tee: course.tee,
  });
  if (error) { console.error("confirm_trip_round_pars failed:", error.message); return "failed"; }
  if (data === true && source === "course" && course.rating != null && course.slope != null) {
    const rated = await db.rpc("set_trip_round_tee_rating", { p_profile: profileId, p_trip: tripId, p_round: roundNumber, p_rating: course.rating, p_slope: course.slope });
    if (rated.error) console.error("set_trip_round_tee_rating failed:", rated.error.message);
  }
  return data === true;
}

/** Organizer sets a scoring group's starting hole (shotgun). False = refused (not organizer, or the group has a score). */
export async function setGroupStartHole(profileId: string, tripId: string, groupId: string, startHole: number): Promise<boolean | "failed"> {
  const { data, error } = await createSupabaseServiceRoleClient().rpc("set_trip_group_start_hole", { p_profile: profileId, p_trip: tripId, p_group: groupId, p_start_hole: startHole });
  if (error) { console.error("set_trip_group_start_hole failed:", error.message); return "failed"; }
  return data === true;
}
