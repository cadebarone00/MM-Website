import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { modernStats } from "@/lib/profile/profileReadModel";
import { libraryIdFromRef } from "./golfGps/courseRefs";
import { publicHistory } from "./tripCardOddsServer";
import type { SavedGolfTrip } from "./golfTripCreate";
import type { TripRoundScoring } from "./tripScoring";
import type { BoardNetInputs } from "./boardTripMatches";

/** Caller has checked trip membership. Read only: never initializes a round or changes a score. */
export async function boardTripNetInputs(trip: SavedGolfTrip, today: string, scores: (TripRoundScoring | null)[]): Promise<Map<number, BoardNetInputs>> {
  const db = createSupabaseServiceRoleClient();
  const members = trip.members.filter(m => m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted"));
  const handicaps = await Promise.all(members.map(async m => {
    const history = await publicHistory(m.profileId!);
    const handicap = modernStats(history.rounds.filter(r => r.datePlayed < today))?.handicapIndex;
    return [m.profileId!, handicap] as const;
  }));
  const handicapById: Record<string, number> = {};
  for (const [id, handicap] of handicaps) if (typeof handicap === "number" && Number.isFinite(handicap)) handicapById[id] = handicap;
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
    out.set(row.round_number, { par, rating, slope, strokeIndex: indices, handicapById });
  }
  return out;
}
