import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import type { SavedGolfTrip } from "@/lib/platform/golfTripCreate";
import { memberPlaceIds } from "@/lib/platform/predictFromSaved";
import { drawFairwayHoles, type PlayerCard } from "@/lib/platform/predictHoles";
import { PAST_POINTS_ON, pointsEdge } from "@/lib/platform/predictMatchPlay";
import { predictPlayers, type PredictProfiles } from "@/lib/platform/predictProfiles";
import { publicHistory } from "@/lib/platform/tripCardOddsServer";
import { modernStats } from "@/lib/profile/profileReadModel";
import { libraryIdFromRef } from "@/lib/platform/golfGps/courseRefs";
import { loadPlayedTripRound } from "@/lib/platform/tripScoringServer";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { roundStatsOn } from "@/lib/platform/roundStatsSetting";
import { getRoundConditions } from "@/lib/platform/weather/weatherService";
import type { RoundCompSettings } from "@/lib/platform/roundCompetition";

/**
 * Predict's real golf for one trip (moved here from the predict-profiles route so the server's own odds use the same data,
 * owner 2026-12-07): each player's handicap + profile from their saved rounds, and each trip round's pars, rating / slope,
 * hole handicaps and every player's own holes. `asOf` / `asOfDay`: as it stood then (rounds played before that day, holes
 * entered before that time).
 */
export async function loadPredictProfiles(trip: SavedGolfTrip, tripId: string, asOf: Date | null = null, asOfDay: string | null = null): Promise<PredictProfiles> {
  const placeIds = memberPlaceIds(trip.members);
  const members = trip.members.filter((m): m is typeof m & { profileId: string } => !!m.profileId && placeIds.includes(m.profileId));
  const history = (await Promise.all(members.map((m) => publicHistory(m.profileId)))).map((h) => {
    if (!asOfDay) return h;
    const rounds = h.rounds.filter((r) => r.datePlayed < asOfDay);
    return { rounds, handicapIndex: modernStats(rounds)?.handicapIndex ?? null };
  });
  // Each round's tee rating / slope (rounds_everywhere.sql); missing columns = no rating.
  const db = createSupabaseServiceRoleClient();
  const { data: rated } = await db.from("golf_trip_rounds")
    .select("round_number, par_tee_rating, par_tee_slope, par_course_ref, momentum_pars").eq("golf_trip_id", tripId);
  const tripRounds = (rated ?? []) as { round_number: number; par_tee_rating: number | string | null; par_tee_slope: number | null; par_course_ref?: string | null; momentum_pars?: number[] | null }[];
  const ordered = [...trip.rounds].sort((a, b) => a.roundNumber - b.roundNumber);
  // Each round's course (owner 2026-12-17): a player's rounds there count 3x for that round's odds.
  const courses = ordered.map((round) => ({ ref: tripRounds.find((r) => r.round_number === round.roundNumber)?.par_course_ref?.trim() || null, name: round.courseName }));
  // Net trip: any round in the competition scored Net or Both (Trip Settings; unset = Gross).
  const values = (await loadSavedTripSetup(trip)).values as Record<string, unknown>;
  const formats = (values.compFormats ?? {}) as Record<string, RoundCompSettings>, included = (values.compRounds ?? {}) as Record<string, boolean>;
  const net = Object.entries(formats).some(([key, f]) => included[key] !== false && f?.scoring && f.scoring !== "Gross");
  // Past Maroon Masters points (owner 2026-12-29), found by the account's old player name; can't be read = none.
  const { data: slugs } = !PAST_POINTS_ON ? { data: [] } : await db.from("profiles").select("id, player_slug").in("id", members.map((m) => m.profileId));
  const slugOf = new Map(((slugs ?? []) as { id: string; player_slug: string | null }[]).map((x) => [x.id, x.player_slug]));
  const players = predictPlayers(members.map((m, i) => ({ pointsEdge: pointsEdge(slugOf.get(m.profileId)), name: m.displayName, rounds: history[i].rounds, handicapIndex: history[i].handicapIndex })),
    asOf ? asOf.getTime() : Date.now(), courses, tripId, net);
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
  // Each round's forecast (owner 2026-12-17): only today and later; a past-as-of view (asOf) uses none.
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10); // any time zone's today is covered
  const forecastDates = asOf ? [] : [...new Set(ordered.map((r) => r.playDate).filter((d): d is string => !!d && d >= yesterday))];
  const forecast = await getRoundConditions(trip.trip.latitude, trip.trip.longitude, forecastDates);
  const rounds: PredictProfiles["rounds"] = await Promise.all(ordered.map(async (round) => {
    const loaded = round.playDate && round.playDate <= today ? await loadPlayedTripRound(trip, round.roundNumber, today) : null;
    const scoring = loaded?.status === "ok" ? loaded.scoring : null;
    // The round's confirmed pars; before anyone starts it they're on the round itself (owner 2026-12-29: Hole Bets need them).
    const saved = tripRounds.find((r) => r.round_number === round.roundNumber)?.momentum_pars;
    const par = scoring?.pars?.pars?.length === 18 ? scoring.pars.pars : saved?.length === 18 ? saved : null;
    const cards: Record<string, PlayerCard> = {};
    const holes: Record<string, (number | null)[]> = {};
    if (scoring) for (const m of members) {
      const own = Array.from({ length: 18 }, (_, h) => scoring.entries.find((e) => e.scoredProfileId === m.profileId && e.enteredByProfileId === m.profileId && e.hole === h + 1
        && (!asOf || Date.parse(e.clientUpdatedAt) < asOf.getTime())));
      const card = own.map((e) => e?.strokes ?? null);
      if (card.some((s) => s !== null)) holes[m.displayName] = card;
      // What they tapped, and where their round stands (owner 2026-12-29: stat bets go by the taps, not the score).
      const group = scoring.groups.find((g) => g.players.some((p) => p.profileId === m.profileId)), me = group?.players.find((p) => p.profileId === m.profileId);
      if (!group || !me) continue;
      const by = (at: string | null | undefined) => !!at && (!asOf || Date.parse(at) < asOf.getTime()), hit = (shot: string | null | undefined) => (shot ? (shot === "center" ? 1 : 0) : null);
      cards[m.displayName] = { fairways: own.map((e) => hit(e?.fairway)), greens: own.map((e) => hit(e?.green)), putts: own.map((e) => e?.putts ?? null), start: group.startHole ?? 1,
        started: by(me.startedAt) || by(group.startedAt) || card.some((s) => s !== null), closed: by(me.submittedAt) || (!!round.playDate && round.playDate < yesterday) };
    }
    const tee = ratingOf.get(round.roundNumber);
    const weather = round.playDate ? forecast[round.playDate] : undefined;
    return { par, rating: Number.isFinite(tee?.rating) ? tee!.rating : null, slope: tee?.slope ?? null, strokeIndex: strokeIndexOf.get(round.roundNumber) ?? null, holes, cards,
      ...(par ? { fairwayHoles: drawFairwayHoles(tripId, round.roundNumber, par) } : {}),
      ...(weather ? { weather } : {}) };
  }));
  // Stats off per round (owner 2026-12-09), so the phone's odds leave out the same stat bets as the server's.
  ordered.forEach((round, i) => { if (!roundStatsOn(values, round.roundNumber)) rounds[i] = { ...rounds[i], stats: false }; });
  return { players, rounds, net };
}

/** Each trip player's newest saved round date (for the server's Predict log line; owner 2026-12-07 debugging). */
export async function newestRoundDates(trip: SavedGolfTrip): Promise<string[]> {
  const placeIds = memberPlaceIds(trip.members);
  const members = trip.members.filter((m): m is typeof m & { profileId: string } => !!m.profileId && placeIds.includes(m.profileId));
  const history = await Promise.all(members.map((m) => publicHistory(m.profileId)));
  return members.flatMap((m, i) => {
    const newest = history[i].rounds.map((r) => r.datePlayed).sort().pop();
    return newest ? [`${m.displayName.split(" ")[0]} ${newest}`] : [];
  });
}
