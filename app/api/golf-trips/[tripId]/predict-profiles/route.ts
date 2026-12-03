import { NextResponse } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { predictPlayers, type PredictProfiles } from "@/lib/platform/predictProfiles";
import { publicHistory } from "@/lib/platform/tripCardOddsServer";
import { libraryIdFromRef } from "@/lib/platform/golfGps/courseRefs";
import { loadPlayedTripRound } from "@/lib/platform/tripScoringServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import type { RoundCompSettings } from "@/lib/platform/roundCompetition";

/**
 * Golf Trip → Predict's real golf (owner 2026-12-02, project_specs.md "Predict uses real handicaps and rounds"), members
 * only: GET → PredictProfiles. Each player's handicap index + scoring profile from every round they've saved (only the
 * numbers, never the rounds), and each trip round's pars, tee rating / slope and every player's own holes so far.
 */
type Params = { params: Promise<{ tripId: string }> };
const noStore = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: Params) {
  const { tripId } = await params;
  const view = await getGolfTrip(tripId);
  if (view.status !== "ok") return NextResponse.json({ error: "Trip not found." }, { status: view.status === "signed-out" ? 401 : 404 });
  const trip = view.trip;
  const placeIds = memberPlaceIds(trip.members);
  const members = trip.members.filter((m): m is typeof m & { profileId: string } => !!m.profileId && placeIds.includes(m.profileId));
  try {
    const history = await Promise.all(members.map((m) => publicHistory(m.profileId)));
    const players = predictPlayers(members.map((m, i) => ({ name: m.displayName, rounds: history[i].rounds, handicapIndex: history[i].handicapIndex })));

    // Each round's tee rating / slope (rounds_everywhere.sql); missing columns = no rating.
    const db = createSupabaseServiceRoleClient();
    const { data: rated } = await db.from("golf_trip_rounds")
      .select("round_number, par_tee_rating, par_tee_slope, par_course_ref").eq("golf_trip_id", tripId);
    const tripRounds = (rated ?? []) as { round_number: number; par_tee_rating: number | string | null; par_tee_slope: number | null; par_course_ref?: string | null }[];
    const ratingOf = new Map(tripRounds.map((r) => [r.round_number, { rating: r.par_tee_rating === null ? null : Number(r.par_tee_rating), slope: r.par_tee_slope }]));
    // Each round's hole handicaps from the course library (owner audit 2026-12-03: the hardest holes play harder).
    const strokeIndexOf = new Map<number, number[]>();
    await Promise.all(tripRounds.map(async (r) => {
      const ref = r.par_course_ref?.trim();
      if (!ref) return;
      let courseId = libraryIdFromRef(ref);
      if (!courseId && !ref.includes(":")) {
        const { data } = await db.from("golf_course_external_ids").select("course_id").eq("external_id", ref).limit(1).maybeSingle();
        courseId = (data as { course_id?: string } | null)?.course_id ?? null;
      }
      if (!courseId) return;
      const { data: holes } = await db.from("golf_holes").select("number, stroke_index").eq("course_id", courseId);
      const list = Array.from({ length: 18 }, (_, h) => ((holes ?? []) as { number: number; stroke_index: number | null }[]).find((x) => x.number === h + 1)?.stroke_index ?? null);
      if (list.every((x): x is number => x !== null) && new Set(list).size === 18) strokeIndexOf.set(r.round_number, list);
    }));

    const today = new Date(Date.now() + 14 * 3600_000).toISOString().slice(0, 10);
    const ordered = [...trip.rounds].sort((a, b) => a.roundNumber - b.roundNumber);
    const rounds: PredictProfiles["rounds"] = await Promise.all(ordered.map(async (round) => {
      const loaded = round.playDate && round.playDate <= today ? await loadPlayedTripRound(trip, round.roundNumber, today) : null;
      const scoring = loaded?.status === "ok" ? loaded.scoring : null;
      const par = scoring?.pars?.pars?.length === 18 ? scoring.pars.pars : null;
      const holes: Record<string, (number | null)[]> = {};
      if (scoring) for (const m of members) {
        const card = Array.from({ length: 18 }, (_, h) => scoring.entries.find((e) => e.scoredProfileId === m.profileId && e.enteredByProfileId === m.profileId && e.hole === h + 1)?.strokes ?? null);
        if (card.some((s) => s !== null)) holes[m.displayName] = card;
      }
      const tee = ratingOf.get(round.roundNumber);
      return { par, rating: Number.isFinite(tee?.rating) ? tee!.rating : null, slope: tee?.slope ?? null, strokeIndex: strokeIndexOf.get(round.roundNumber) ?? null, holes };
    }));
    // Net trip: any round in the competition scored Net or Both (Trip Settings; unset = Gross).
    const values = (await loadSavedTripSetup(trip)).values as Record<string, unknown>;
    const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>, included = (values.compRounds ?? {}) as Record<string, boolean>;
    const net = Object.entries(formats).some(([key, f]) => included[key] !== false && f?.scoring && f.scoring !== "Gross");
    return NextResponse.json({ players, rounds, net } satisfies PredictProfiles, { headers: noStore });
  } catch (error) {
    console.error("predict profiles failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Couldn't load player profiles." }, { status: 500, headers: noStore });
  }
}
