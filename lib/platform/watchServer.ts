import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getCodeTournament } from "./codeTournamentsServer.ts";
import type { SavedGolfTrip } from "./golfTripCreate.ts";
import { loadWithdrawals, withMemberPhotos, withWithdrawnPlaces } from "./golfTripsServer.ts";
import { setupForViewer, type TripSetupSnapshot } from "./savedTripSetup.ts";
import { loadSavedTripSetup } from "./savedTripSetupServer.ts";
import { getTripRoundScoring, tripToday } from "./tripScoringServer.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import type { BoardNetInputs } from "./boardTripMatches.ts";
import { boardTripNetInputs } from "./boardTripNetServer.ts";
import { watchedResults } from "./watchRound.ts";
import { getLeague } from "./leaguesServer.ts";
import { spectatorLeague, spectatorTournament, spectatorTrip, tripLivePlace, watchRoundNumber, type WatchView } from "./watchView.ts";

/**
 * Watch codes (supabase/watch_codes.sql): anyone with the code, signed in or not, gets a read-only view. The server
 * reads as the organizer (service-role key) and strips the reply (lib/platform/watchView.ts) before it leaves.
 * Never import this from a client component.
 */

export type WatchLoad = { status: "ok"; view: WatchView } | { status: "missing" } | { status: "not_installed" } | { status: "failed" };

/** Everyone watching one event shares its answer for this long, so 50 phones checking don't work the trip out 50 times. */
const SHARED_MS = 10_000;
const shared = new Map<string, { at: number; load: Promise<WatchLoad> }>();

export async function loadWatch(code: string): Promise<WatchLoad> {
  const db = createSupabaseServiceRoleClient();
  const { data, error } = await db.rpc("find_watch_code", { p_code: code });
  if (error) {
    if (error.code === "PGRST202" || error.code === "42883" || error.code === "42P01") return { status: "not_installed" };
    console.error("find_watch_code failed:", error.message);
    return { status: "failed" };
  }
  const found = data as { kind: "tournament" | "trip" | "league"; id: string; organizer: string | null } | null;
  if (!found?.organizer) return { status: "missing" };
  // The code is checked every time (above), so an event switched to Private stops at once.
  const now = Date.now(), key = `${found.kind}:${found.id}`;
  for (const [old, entry] of shared) if (now - entry.at >= SHARED_MS) shared.delete(old);
  const kept = shared.get(key);
  if (kept) return kept.load;
  const load = viewFor({ kind: found.kind, id: found.id, organizer: found.organizer }, `watch-${code.toUpperCase().replace(/[^A-Z0-9]/g, "")}`, true);
  shared.set(key, { at: now, load });
  // A failed answer isn't kept: the next check tries again.
  const drop = () => { if (shared.get(key)?.load === load) shared.delete(key); };
  load.then((r) => { if (r.status !== "ok") drop(); }, drop);
  return load;
}

/**
 * The same stripped view by event id, for a signed-in viewer the caller already checked may see the event (the live
 * round sheet, project_specs.md "Live round profile", owner 2026-12-07). No watch code is involved or returned.
 */
export async function loadEventView(kind: "trip" | "tourney" | "league", id: string): Promise<WatchLoad> {
  const db = createSupabaseServiceRoleClient();
  let organizer: string | null = null;
  if (kind === "trip") {
    const { data } = await db.from("golf_trip_members").select("profile_id").eq("golf_trip_id", id).eq("role", "organizer").limit(1).maybeSingle();
    organizer = (data as { profile_id?: string | null } | null)?.profile_id ?? null;
  } else {
    const { data } = await db.from(kind === "tourney" ? "code_tournaments" : "leagues").select("organizer").eq("id", id).maybeSingle();
    organizer = (data as { organizer?: string | null } | null)?.organizer ?? null;
  }
  if (!organizer) return { status: "missing" };
  return viewFor({ kind: kind === "tourney" ? "tournament" : kind, id, organizer }, `event-${kind}`, false);
}

/**
 * The trip's round numbers that are under way: the organizer turned the round on, or a group started or has a score
 * (assignments_locked_at is stamped by the first hole entry). Two small reads; no scores are loaded to find out.
 * A database without started_at (golf_trip_start_round.sql) is read on the first-score stamp alone. Never throws.
 */
async function activeRoundNumbers(tripId: string): Promise<number[]> {
  const db = createSupabaseServiceRoleClient();
  type Row = { assignments_locked_at: string | null; started_at?: string | null; golf_trip_rounds: { round_number: number } | { round_number: number }[] | null };
  let { data, error } = await db.from("scoring_groups").select("assignments_locked_at, started_at, golf_trip_rounds(round_number)").eq("golf_trip_id", tripId);
  if (error) ({ data, error } = await db.from("scoring_groups").select("assignments_locked_at, golf_trip_rounds(round_number)").eq("golf_trip_id", tripId) as unknown as { data: typeof data; error: typeof error });
  if (error) { console.error("watch round pick failed:", error.message); return []; }
  const played = ((data ?? []) as unknown as Row[]).flatMap((group) => {
    const round = Array.isArray(group.golf_trip_rounds) ? group.golf_trip_rounds[0] : group.golf_trip_rounds;
    return round && (group.assignments_locked_at || group.started_at) ? [round.round_number] : [];
  });
  // A round the organizer turned on for everyone (golf_trip_round_moments.sql) counts before its first group starts.
  // A database without that column: the groups alone decide.
  const on = await db.from("golf_trip_rounds").select("round_number").eq("golf_trip_id", tripId).not("turned_on_at", "is", null);
  return [...played, ...(on.error ? [] : ((on.data ?? []) as { round_number: number }[]).map((r) => r.round_number))];
}

async function viewFor(found: { kind: "tournament" | "trip" | "league"; id: string; organizer: string }, watchId: string, results: boolean): Promise<WatchLoad> {
  const db = createSupabaseServiceRoleClient();
  if (found.kind === "tournament") {
    const result = await getCodeTournament(found.organizer, found.id);
    if (!result.ok) return { status: result.code === "not_installed" ? "not_installed" : "failed" };
    return result.value ? { status: "ok", view: { kind: "tournament", tournament: { ...spectatorTournament(result.value), id: watchId } } } : { status: "missing" };
  }

  if (found.kind === "league") {
    const result = await getLeague(found.organizer, found.id);
    if (!result.ok) return { status: result.code === "not_installed" ? "not_installed" : "failed" };
    return result.value ? { status: "ok", view: { kind: "league", league: spectatorLeague(result.value, watchId) } } : { status: "missing" };
  }

  const { data: tripData, error: tripError } = await db.rpc("get_golf_trip", { p_profile: found.organizer, p_trip: found.id });
  if (tripError) { console.error("get_golf_trip (watch) failed:", tripError.message); return { status: "failed" }; }
  const saved = tripData as SavedGolfTrip | null;
  if (!saved) return { status: "missing" };
  // Photos only where the player shows them publicly (an empty viewer id is nobody's own profile).
  // This year's edition name too (owner 2026-12-31: under the trip's name on the in-app watch screen). A database without
  // trip folders, or a read that fails, just leaves it out.
  const [photos, withdrawals, edition] = await Promise.all([withMemberPhotos(saved.members, ""), results ? loadWithdrawals(found.id) : undefined,
    db.from("golf_trips").select("edition_name").eq("id", found.id).maybeSingle()]);
  const editionName = edition.error ? null : ((edition.data as { edition_name?: string | null } | null)?.edition_name ?? "").trim() || null;
  const trip: SavedGolfTrip = { ...saved, members: withWithdrawnPlaces(photos, withdrawals), ...(withdrawals ? { withdrawals } : {}) };
  // The latest round that has been started or has a score, else the first round (owner 2026-12-30: no clock; the page
  // shows what the scores say). Its saved groups and scores (read only, nothing is created).
  const active = await activeRoundNumbers(found.id);
  const roundNumber = watchRoundNumber(trip.rounds, active);
  // The whole trip's results (project_specs.md "Balata Live scores") need every round so far, not just the shown one.
  const numbers = [...new Set([...(results ? active : []), ...(roundNumber !== null ? [roundNumber] : [])])].sort((a, b) => a - b);
  // A round that can't be read is tried once more, then left out (like the trip page): one bad round never blanks the event.
  const read = (n: number) => getTripRoundScoring(found.organizer, found.id, n).catch(() => "failed" as const);
  const loaded = await Promise.all(numbers.map(async (n) => { const first = await read(n); return first === "failed" ? read(n) : first; }));
  const scored = loaded.filter((s): s is TripRoundScoring => s !== null && s !== "failed");
  const scoring = scored.find((s) => s.roundNumber === roundNumber) ?? null;
  const setup = setupForViewer(await loadSavedTripSetup(trip), false);
  const match = results ? watchedResults(trip, setup, scored.filter((s) => s.groups.length > 0), roundNumber, await netInputsFor(trip, setup, scored)) : undefined;
  // The location only rides along for a Public trip (it's in the directory then): TV mode shows it under the name.
  return { status: "ok", view: { kind: "trip", trip: { ...spectatorTrip(trip, scoring, setup, watchId, match), place: tripLivePlace(saved.trip), editionName } } };
}

/** Handicap strokes, only when a round is scored Net or Both. They stay on the server: watchers get the net scores. */
async function netInputsFor(trip: SavedGolfTrip, setup: TripSetupSnapshot, scored: TripRoundScoring[]): Promise<Record<number, BoardNetInputs>> {
  const formats = Object.values((setup.values.compFormats ?? {}) as Record<string, { scoring?: string } | null>);
  if (!formats.some((f) => f?.scoring === "Net" || f?.scoring === "Both")) return {};
  return Object.fromEntries(await boardTripNetInputs(trip, await tripToday(trip.trip.id), scored).catch(() => new Map<number, BoardNetInputs>()));
}
