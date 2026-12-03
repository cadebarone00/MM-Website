import { NextResponse } from "next/server";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTrip } from "@/lib/platform/golfTripsServer";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { predictPlayers, type PredictProfiles } from "@/lib/platform/predictProfiles";
import { publicHistory } from "@/lib/platform/tripCardOddsServer";
import { loadPlayedTripRound } from "@/lib/platform/tripScoringServer";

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
    const { data: rated } = await createSupabaseServiceRoleClient().from("golf_trip_rounds")
      .select("round_number, par_tee_rating, par_tee_slope").eq("golf_trip_id", tripId);
    const ratingOf = new Map(((rated ?? []) as { round_number: number; par_tee_rating: number | string | null; par_tee_slope: number | null }[])
      .map((r) => [r.round_number, { rating: r.par_tee_rating === null ? null : Number(r.par_tee_rating), slope: r.par_tee_slope }]));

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
      return { par, rating: Number.isFinite(tee?.rating) ? tee!.rating : null, slope: tee?.slope ?? null, holes };
    }));
    return NextResponse.json({ players, rounds } satisfies PredictProfiles, { headers: noStore });
  } catch (error) {
    console.error("predict profiles failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Couldn't load player profiles." }, { status: 500, headers: noStore });
  }
}
