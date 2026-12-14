import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { modernStats } from "@/lib/profile/profileReadModel";
import { libraryIdFromRef } from "./golfGps/courseRefs";
import { publicHistory } from "./tripCardOddsServer";
import type { SavedGolfTrip } from "./golfTripCreate";
import type { TripRoundScoring } from "./tripScoring";
import type { BoardNetInputs } from "./boardTripMatches";
import { handicapDate } from "./tripPlayedRounds";

/**
 * Caller has checked trip membership. Read only: never initializes a round or changes a score.
 * Each round's handicaps are frozen as of that round's play date (history played before it), so a finished net match
 * never changes winner on a later day (Ruling R9). A round with no date (or a future one) uses `today`.
 */
export async function boardTripNetInputs(trip: SavedGolfTrip, today: string, scores: (TripRoundScoring | null)[]): Promise<Map<number, BoardNetInputs>> {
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
  if (error) return new Map();
  const out = new Map<number, BoardNetInputs>();
  for (const row of data ?? []) {
    const score = scores.find(s => s?.roundNumber === row.round_number);
    const par = score?.pars?.pars, rating = Number(row.par_tee_rating), slope = Number(row.par_tee_slope);
    if (!par || par.length !== 18 || row.par_tee_rating == null || row.par_tee_slope == null || !Number.isFinite(rating) || !Number.isFinite(slope) || !row.par_course_ref) continue;
    let courseId = libraryIdFromRef(row.par_course_ref);
    if (!courseId && !row.par_course_ref.includes(":")) {
      const { data: external } = await db.from("golf_course_external_ids").select("course_id").eq("external_id", row.par_course_ref).limit(1).maybeSingle();
      courseId = external?.course_id ?? null;
    }
    if (!courseId) continue;
    const { data: holes, error: holeError } = await db.from("golf_holes").select("number, stroke_index").eq("course_id", courseId);
    if (holeError) continue;
    const indices = Array.from({ length: 18 }, (_, i) => holes?.find(h => h.number === i + 1)?.stroke_index);
    if (!indices.every((n): n is number => Number.isInteger(n) && n >= 1 && n <= 18) || new Set(indices).size !== 18) continue;
    out.set(row.round_number, { par, rating, slope, strokeIndex: indices, handicapById: handicapsAsOf(asOfDate(row.round_number)) });
  }
  return out;
}
