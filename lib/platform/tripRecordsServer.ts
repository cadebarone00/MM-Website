import "server-only";
import { getCurrentProfileForRequest, tripProfileId, type CurrentProfile } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { boardTripNetInputs } from "./boardTripNetServer";
import type { GolfTripSummary } from "./golfTripCreate";
import { getGolfTripForProfile, getUserGolfTripsForProfile } from "./golfTripsServer";
import { importedTripFromJson } from "./pastTripModel";
import { loadSavedTripSetup } from "./savedTripSetupServer";
import { roundsToLoad } from "./tripPlayedRounds";
import { importedRecTrip } from "./tripRecords/fromImported";
import { liveRecTrip } from "./tripRecords/fromLive";
import { samePeople } from "./tripRecords/people";
import type { RecTrip } from "./tripRecords/types";
import { recordsView, type RecordsReply } from "./tripRecords/view";
import { resultsInputFromTrip } from "./tripResults/fromTrip";
import { tripResults } from "./tripResults/index";
import { getTripRoundScoring } from "./tripScoringServer";
import type { TripRoundScoring } from "./tripScoring";
import { recordSeries } from "./tripFolders";
import { tripModForCode, type TripMod } from "./tripMods";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };
const failure = (status: number, code: string, error: string) => Response.json({ ok: false, code, error }, { status, headers });
const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

/**
 * Trip Records (project_specs.md, owner 2026-12-20). Only trips the viewer is on are ever read. Worked out fresh each time.
 * If any trip can't be read the whole reply fails: records missing a trip would be wrong, and look right.
 */
export async function tripRecordsResponse(request: Request): Promise<Response> {
  try {
    const current = await getCurrentProfileForRequest(request);
    if (current.status === "signed-out") return failure(401, "unauthorized", "Sign in to view records.");
    if (!tripProfileId(current)) return failure(403, "profile_required", "Set up your profile first.");
    const params = new URL(request.url).searchParams;
    const reply = await readTripRecords(current, params.get("series"), Number(params.get("year")));
    return Response.json({ ok: true, ...reply }, { headers });
  } catch (error) {
    console.error("trip records failed:", error instanceof Error ? error.message : error);
    return failure(503, "unavailable", "Records are temporarily unavailable.");
  }
}

/** The series asked for (else the one with the most trips) and the year asked for (else every year). Throws when anything can't be read. */
export async function readTripRecords(current: CurrentProfile, seriesKey: string | null, asked: number): Promise<RecordsReply> {
  const result = await getUserGolfTripsForProfile(current);
  if (result.status !== "ok") throw new Error("the trips list could not be read");
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" }); // the app's own past / upcoming split
  // Records belong to the trip folder (owner 2026-12-23): the key is the folderId, only years the viewer played.
  const groups = recordSeries(result.trips, today);
  const yearsOf = (trips: GolfTripSummary[]) => [...new Set(trips.map((t) => Number(t.startDate.slice(0, 4))))];
  const series = groups.map((g) => ({ key: g.key, name: g.name, years: yearsOf(g.trips) }));
  const picked = groups.find((g) => g.key === seriesKey) ?? groups[0];
  if (!picked) return { series, key: null, year: null, view: null };
  // The folder's mod (owner 2026-12-23): any of my trips in this folder carrying one (Maroon Masters) dresses its records.
  const inFolder = result.trips.filter((t) => (t.folderId ?? t.id) === picked.key).map((t) => t.id);
  const [read, mod] = await Promise.all([readRecTrips(current, picked.trips, today), folderMod(inFolder)]);
  const trips = samePeople(read);
  const year = yearsOf(picked.trips).includes(asked) ? asked : null;
  return { series, key: picked.key, year, view: recordsView(trips, year), mod };
}

/** A look only: a failed read just means the normal colors. */
async function folderMod(ids: string[]): Promise<TripMod | null> {
  const { data, error } = await createSupabaseServiceRoleClient().from("golf_trips").select("trip_code").in("id", ids);
  if (error) return null;
  return (data as { trip_code: string | null }[]).map((row) => tripModForCode(row.trip_code)).find(Boolean) ?? null;
}

async function readRecTrips(current: CurrentProfile, trips: GolfTripSummary[], today: string): Promise<RecTrip[]> {
  const db = createSupabaseServiceRoleClient(), ids = trips.map((t) => t.id);
  const [saved, members] = await Promise.all([
    db.from("golf_trip_imported_results").select("golf_trip_id, results").in("golf_trip_id", ids),
    db.from("golf_trip_members").select("id, golf_trip_id, profile_id").in("golf_trip_id", ids),
  ]);
  if (saved.error || members.error) throw new Error((saved.error ?? members.error)!.message);
  const imported = new Map((saved.data as { golf_trip_id: string; results: unknown }[]).map((row) => [row.golf_trip_id, row.results]));
  const spots = members.data as { id: string; golf_trip_id: string; profile_id: string | null }[];
  const read = await Promise.all(trips.map(async ({ id, endDate }) => {
    if (!imported.has(id)) return readLive(current, id, today, endDate < today);
    const trip = importedTripFromJson(imported.get(id));
    if (!trip) throw new Error(`past trip ${id} could not be read`);
    return importedRecTrip(id, trip, Object.fromEntries(spots.flatMap((m) => m.golf_trip_id === id && m.profile_id ? [[m.id, m.profile_id]] : [])));
  }));
  return read.filter((t): t is RecTrip => t !== null);
}

/** A trip built in the app, read like its Golf tab; null = nobody has submitted a card yet. */
async function readLive(current: CurrentProfile, id: string, today: string, over: boolean): Promise<RecTrip | null> {
  const found = await getGolfTripForProfile(id, current);
  if (found.status !== "ok") throw new Error(`trip ${id} could not be read`);
  const { trip, viewer } = found;
  const loaded = await Promise.all(roundsToLoad(trip.rounds, today, null).map((n) => getTripRoundScoring(viewer.profileId, id, n)));
  if (loaded.includes("failed")) throw new Error(`a round of trip ${id} could not be read`);
  const played = loaded.filter((r): r is TripRoundScoring => r !== null && r !== "failed" && r.groups.length > 0);
  if (!played.length) return null;
  const [setup, net] = await Promise.all([loadSavedTripSetup(trip), boardTripNetInputs(trip, today, played)]);
  const input = resultsInputFromTrip(trip, setup, played, Object.fromEntries(net), null);
  const results = tripResults(input), values = setup.values as Record<string, unknown>;
  // No competition type saved (older trips): picked teams count as a team competition, like the archive's final score.
  const types = values.localCompetitionType as { team?: unknown } | undefined, names = Array.isArray(values.teamNames) ? values.teamNames : [];
  const rec = liveRecTrip(trip, input, types && !text(types.team) ? { ...results, team: null } : results, [text(names[0]) ?? "Team A", text(names[1]) ?? "Team B"], over);
  return rec.cards.length || rec.matches.length ? rec : null;
}
