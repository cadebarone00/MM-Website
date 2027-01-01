import "server-only";
import { getCurrentProfile, getCurrentProfileForRequest, tripProfileId } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTripForProfile, getUserGolfTripsForProfile } from "@/lib/platform/golfTripsServer";
import { validSetup } from "@/lib/platform/savedTripSetup";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { tripGolfView } from "@/lib/platform/tripHome";
import { tripModOf } from "@/lib/platform/tripModServer";
import { loadEngineInputs } from "@/lib/platform/tripResults/server";
import { readLiveTripScoring } from "@/lib/platform/tripScoringServer";
import { myLiveRound, pickLiveRound, startPromptDue, type MyLiveRound, type StartPrompt } from "./myLiveRound.ts";
import { myLiveSharedRound, getSharedRound } from "@/lib/platform/sharedRoundsServer";
import { playLiveRound, PLAY_STARTING_MINUTES, scheduledPlayActivity } from "./playLiveRound.ts";
import { OVER_MINUTES } from "./myLiveRound.ts";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow, myTripRounds, tripPlaceIds } from "./reminders.ts";

/**
 * Live Activity S3: the signed-in player's Live Activity right now, across their trips (app/api/app/live-activity).
 * Only trips with one of MY rounds today (trip-local) load their scores, so most days this is two small reads. Read only:
 * it never creates scoring groups. Also answers whether my group's Start round screen is due (spec "Start round").
 */
export type MyRoundNow = { activity: MyLiveRound | null; prompt: StartPrompt | null };
export type MyLiveRoundLoad = { status: "signed-out" } | { status: "failed" } | { status: "ok"; now: MyRoundNow };
const NOTHING: MyRoundNow = { activity: null, prompt: null };

const db = () => createSupabaseServiceRoleClient();
type TripRow = { id: string; time_zone: string | null };
type MemberRow = { golf_trip_id: string; profile_id: string | null; invitation_status: string; role: string };

export async function loadMyLiveRound(now = new Date(), request?: Request): Promise<MyLiveRoundLoad> {
  const current = request ? await getCurrentProfileForRequest(request) : await getCurrentProfile();
  if (current.status === "signed-out") return { status: "signed-out" };
  const meId = tripProfileId(current);
  if (!meId) return { status: "ok", now: NOTHING };
  const sharedId = await myLiveSharedRound(meId);
  if (!sharedId.ok && sharedId.code !== "not_installed") return { status: "failed" };
  let play: MyLiveRound | null = null;
  if (sharedId.ok && sharedId.value) {
    const shared = await getSharedRound(meId, sharedId.value);
    if (!shared.ok) return { status: "failed" };
    if (shared.value) play = playLiveRound(shared.value, meId, now);
  }
  play ??= await recentPlayRound(meId, now) ?? await startingPlayRound(meId, now);
  const list = await getUserGolfTripsForProfile(current);
  if (list.status === "signed-out") return { status: "signed-out" };
  if (list.status === "error") return { status: "failed" };

  // Trips on around today (a day either side covers every time zone); the exact trip-local day is checked below.
  const day = (offset: number) => new Date(now.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
  const ids = list.trips.filter((t) => t.startDate <= day(1) && t.endDate >= day(-1)).map((t) => t.id);
  if (!ids.length) return { status: "ok", now: { activity: play, prompt: null } };

  const [trips, members, setups] = await Promise.all([
    db().from("golf_trips").select("id, time_zone").in("id", ids),
    db().from("golf_trip_members").select("golf_trip_id, profile_id, invitation_status, role").in("golf_trip_id", ids).order("created_at"),
    db().from("golf_trip_setup").select("golf_trip_id, settings, basis").in("golf_trip_id", ids),
  ]);
  if (trips.error || members.error || setups.error) return { status: "failed" };
  const zoneOf = new Map(((trips.data ?? []) as TripRow[]).map((t) => [t.id, isTimeZone(t.time_zone) ? t.time_zone : DEFAULT_TRIP_TIME_ZONE]));
  const setupOf = new Map(((setups.data ?? []) as { golf_trip_id: string; settings: unknown; basis: { rounds?: unknown } | null }[]).map((s) => [s.golf_trip_id, s]));

  const found: MyLiveRound[] = [];
  const prompts: StartPrompt[] = [];
  let startRound: boolean | null = null;
  for (const tripId of ids) {
    const setup = setupOf.get(tripId);
    if (!setup || !validSetup(setup.settings) || !setup.basis || !Array.isArray(setup.basis.rounds)) continue;
    const values = setup.settings as Record<string, unknown>;
    const nowLocal = localNow(zoneOf.get(tripId) ?? DEFAULT_TRIP_TIME_ZONE, now);
    const placeIds = tripPlaceIds(((members.data ?? []) as MemberRow[]).filter((m) => m.golf_trip_id === tripId));
    const rounds = myTripRounds(values, setup.basis as never, placeIds, meId);
    if (!rounds.some((r) => r.date === nowLocal.slice(0, 10))) continue;

    const view = await getGolfTripForProfile(tripId, current);
    if (view.status !== "ok") continue;
    const live = await readLiveTripScoring(view.trip, meId, nowLocal.slice(0, 10));
    startRound ??= await startRoundInstalled();
    const snapshot = await loadSavedTripSetup(view.trip);
    // The results engine's numbers, like the Golf tab (owner 2026-12-30, one truth): every played round + handicap inputs.
    // Without them every match read all square and the team points only counted today's round.
    // If a played round can't be read (a database read failed for a moment), or the engine fails, the whole answer is
    // "try again" (owner 2026-12-31): the phone keeps what it shows and asks again within a minute, like the push sender
    // (islandPushServer). Before, it fell back to today's round only, so team points and totals could be missing rounds.
    const shown = snapshot.values as Record<string, unknown>;
    let golf: ReturnType<typeof tripGolfView>;
    try {
      const results = await loadEngineInputs(view.trip, snapshot, meId, nowLocal.slice(0, 10), live ? [live] : []);
      if (results.notLoaded.length) { console.error("Live Activity: couldn't read played rounds", results.notLoaded.join(", "), "of trip", tripId); return { status: "failed" }; }
      golf = tripGolfView(view.trip, shown, live, meId, results);
    } catch (e) {
      console.error("Live Activity: results engine failed:", e instanceof Error ? e.message : e);
      return { status: "failed" };
    }
    const mine = myLiveRound({
      tripId, tripName: view.trip.trip.name, tripCode: view.trip.trip.trip_code ?? null, mod: await tripModOf(tripId, view.trip.trip.trip_code), meId, me: golf.viewerName, rounds, scoring: live,
      match: golf.match, structure: golf.structure, setup: snapshot.values as Record<string, unknown>, now, nowLocal, startRound,
    });
    if (mine) found.push(mine);
    const prompt = startPromptDue({ tripId, meId, rounds, scoring: live, nowLocal, startRound });
    if (prompt) prompts.push(prompt);
  }
  return { status: "ok", now: { activity: play ?? pickLiveRound(found), prompt: prompts.sort((a, b) => a.teeAt.localeCompare(b.teeAt))[0] ?? null } };
}

/** supabase/golf_trip_start_round.sql has been run (scoring_groups.started_at exists). */
export async function startRoundInstalled(): Promise<boolean> {
  const { error } = await db().from("scoring_groups").select("started_at").limit(1);
  return !error;
}

/**
 * Play's Post Round (Round Moments Step 3): the Play round I submitted in the last 60 minutes, shown as Final.
 * (my_live_shared_round forgets a round once my card is in.) Any read failure = nothing extra.
 */
async function recentPlayRound(meId: string, now: Date): Promise<MyLiveRound | null> {
  const since = new Date(now.getTime() - OVER_MINUTES * 60_000).toISOString();
  const row = await db().from("shared_round_players").select("round_id").eq("profile_id", meId).eq("status", "joined")
    .gte("submitted_at", since).order("submitted_at", { ascending: false }).limit(1).maybeSingle();
  if (row.error || !row.data) return null;
  const shared = await getSharedRound(meId, (row.data as { round_id: string }).round_id);
  return shared.ok && shared.value ? playLiveRound(shared.value, meId, now) : null;
}

/** Play's Starting Round: my scheduled Play round (host or joined) teeing off in the next 30 minutes. */
async function startingPlayRound(meId: string, now: Date): Promise<MyLiveRound | null> {
  const until = new Date(now.getTime() + PLAY_STARTING_MINUTES * 60_000).toISOString();
  const joined = await db().from("play_round_lobby_players").select("lobby_id").eq("profile_id", meId).eq("status", "joined");
  if (joined.error) return null;
  const ids = ((joined.data ?? []) as { lobby_id: string }[]).map((r) => r.lobby_id);
  const lobbies = await db().from("play_round_lobbies").select("id, host, setup, scheduled_at, time_zone").eq("status", "open")
    .gt("scheduled_at", now.toISOString()).lte("scheduled_at", until).order("scheduled_at").limit(20);
  if (lobbies.error) return null;
  for (const lobby of (lobbies.data ?? []) as { id: string; host: string; setup: unknown; scheduled_at: string | null; time_zone: string | null }[]) {
    if (!lobby.scheduled_at || !(lobby.host === meId || ids.includes(lobby.id))) continue;
    const course = (lobby.setup as { form?: { course?: { name?: string } } } | null)?.form?.course?.name ?? "";
    const zone = isTimeZone(lobby.time_zone) ? lobby.time_zone : DEFAULT_TRIP_TIME_ZONE;
    return scheduledPlayActivity({ id: lobby.id, course, scheduledAt: lobby.scheduled_at, timeZone: zone }, "", now);
  }
  return null;
}
