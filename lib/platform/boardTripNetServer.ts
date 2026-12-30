import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { modernStats } from "@/lib/profile/profileReadModel";
import { libraryIdFromRef } from "./golfGps/courseRefs";
import { publicHistory } from "./tripCardOddsServer";
import type { SavedGolfTrip } from "./golfTripCreate";
import type { TripRoundScoring } from "./tripScoring";
import type { BoardNetInputs } from "./boardTripMatches";
import { handicapDate } from "./tripPlayedRounds";
import { roundInputs, type RoundCourse, type RoundInputs } from "./roundInputs/roundInputs";

/** One round's course facts and each member's handicap as of that round's date. */
export interface TripRoundCourse { course: RoundCourse; handicapById: Record<string, number> }

/**
 * Caller has checked trip membership. Read only: never initializes a round or changes a score.
 * THE reading of a trip's rounds for strokes and pars (Lane 3, strokes + pars truth, owner 2026-12-30): every round's
 * pars, tee rating and slope, the course's hole handicaps, and each member's handicap frozen as of that round's play
 * date (history played before it), so a finished net result never changes on a later day (Ruling R9). A round with no
 * date (or a future one) uses `today`. Whatever a round is missing comes back as null, never as a made-up value.
 */
export async function tripRoundCourses(trip: SavedGolfTrip, today: string, scores: (TripRoundScoring | null)[]): Promise<Map<number, TripRoundCourse>> {
  const db = createSupabaseServiceRoleClient();
  const members = trip.members.filter(m => m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted"));
  const histories = await Promise.all(members.map(async m => [m.profileId!, (await publicHistory(m.profileId!)).rounds] as const));
  const byDate = new Map<string, Record<string, number>>();
  const handicapsAsOf = (date: string): Record<string, number> => {
    const cached = byDate.get(date);
    if (cached) return cached;
    const handicapById: Record<string, number> = {};
    for (const [id, rounds] of histories) {
      const handicap = modernStats(rounds.filter(r => r.datePlayed < date))?.handicapIndex;
      if (typeof handicap === "number" && Number.isFinite(handicap)) handicapById[id] = handicap;
    }
    byDate.set(date, handicapById);
    return handicapById;
  };
  const asOfDate = (roundNumber: number) => handicapDate(trip.rounds, roundNumber, today);
  const { data, error } = await db.from("golf_trip_rounds").select("round_number, par_tee_rating, par_tee_slope, par_course_ref").eq("golf_trip_id", trip.trip.id);
  if (error) throw new Error(error.message);
  const out = new Map<number, TripRoundCourse>();
  for (const row of data ?? []) {
    const score = scores.find(s => s?.roundNumber === row.round_number);
    const par = score?.pars?.pars, rating = Number(row.par_tee_rating), slope = Number(row.par_tee_slope);
    const rated = row.par_tee_rating != null && row.par_tee_slope != null && Number.isFinite(rating) && Number.isFinite(slope);
    let strokeIndex: number[] | null = null;
    if (row.par_course_ref) {
      let courseId = libraryIdFromRef(row.par_course_ref);
      if (!courseId && !row.par_course_ref.includes(":")) {
        const { data: external } = await db.from("golf_course_external_ids").select("course_id").eq("external_id", row.par_course_ref).limit(1).maybeSingle();
        courseId = external?.course_id ?? null;
      }
      if (courseId) {
        const { data: holes, error: holeError } = await db.from("golf_holes").select("number, stroke_index").eq("course_id", courseId);
        const indices = holeError ? [] : Array.from({ length: 18 }, (_, i) => holes?.find(h => h.number === i + 1)?.stroke_index);
        if (indices.length === 18 && indices.every((n): n is number => Number.isInteger(n) && n >= 1 && n <= 18) && new Set(indices).size === 18) strokeIndex = indices;
      }
    }
    out.set(row.round_number, { course: { pars: par && par.length === 18 ? par : null, rating: rated ? rating : null, slope: rated ? slope : null, strokeIndex },
      handicapById: handicapsAsOf(asOfDate(row.round_number)) });
  }
  return out;
}

/** The strokes answer for each round (lib/platform/roundInputs): what Counting Scores, team strokes and Pairs are handed. */
export async function tripRoundInputs(trip: SavedGolfTrip, today: string, scores: (TripRoundScoring | null)[], players: string[]): Promise<Map<number, RoundInputs>> {
  const courses = await tripRoundCourses(trip, today, scores);
  return new Map([...courses].map(([round, { course, handicapById }]) => [round, roundInputs(course, players, handicapById)]));
}

/**
 * The results engine's inputs: the rounds where a stroke can be placed on a hole (pars and hole handicaps). A tee with
 * no rating or slope saved still plays net, off the handicap index (before 2026-12-30 such a round silently gave
 * nobody any strokes). The same reading as `tripRoundCourses`. A failed read gives no rounds, as before.
 */
export async function boardTripNetInputs(trip: SavedGolfTrip, today: string, scores: (TripRoundScoring | null)[]): Promise<Map<number, BoardNetInputs>> {
  const courses = await tripRoundCourses(trip, today, scores).catch(() => new Map<number, TripRoundCourse>());
  const out = new Map<number, BoardNetInputs>();
  for (const [round, { course, handicapById }] of courses) {
    if (!course.pars || !course.strokeIndex) continue;
    out.set(round, { par: course.pars, rating: course.rating, slope: course.slope, strokeIndex: course.strokeIndex, handicapById });
  }
  return out;
}
