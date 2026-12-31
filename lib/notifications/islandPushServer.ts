import "server-only";
import { after } from "next/server";
import type { User } from "@supabase/supabase-js";
import type { CurrentProfile } from "@/lib/profile/currentProfile";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { getGolfTripForProfile } from "@/lib/platform/golfTripsServer";
import { validSetup } from "@/lib/platform/savedTripSetup";
import { loadSavedTripSetup } from "@/lib/platform/savedTripSetupServer";
import { tripGolfView } from "@/lib/platform/tripHome";
import { tripModOf } from "@/lib/platform/tripModServer";
import { loadEngineInputs } from "@/lib/platform/tripResults/server";
import { readTodaysTripScoring } from "@/lib/platform/tripScoringServer";
import { myScoringToday } from "@/lib/platform/tripScoring";
import { isBundleId } from "./apnsLiveActivity.ts";
import { apnsReady, sendIslandPushes, type IslandSend } from "./apnsServer.ts";
import { planIslandPushes, type IslandTokenRow } from "./islandPushPlan.ts";
import { myLiveRound, type MyLiveRound } from "./myLiveRound.ts";
import { startRoundInstalled } from "./myLiveRoundServer.ts";
import { DEFAULT_TRIP_TIME_ZONE, isTimeZone, localNow, myTripRounds, tripPlaceIds } from "./reminders.ts";

/**
 * Live Activity S4 (project_specs.md "Live Activity S4"): keeps every player's round Live Activity on one trip up to date
 * with the app closed. Called after a score save, a card submit or a group starting (`pushIslands`, never waits), and by
 * the 5-minute timer (pop-ups 60 min before tee, ending rounds that are over). Off until supabase/live_activity_push.sql
 * is run and the APNs key is set.
 */
const db = () => createSupabaseServiceRoleClient();
type TokenRecord = { token: string; profile_id: string; kind: "start" | "update"; bundle_id: string; golf_trip_id: string | null; round_number: number | null; last_state: string | null; ended: boolean };
type MemberRow = { golf_trip_id: string; profile_id: string | null; invitation_status: string; role: string };

/** The trip loaders only need whose view it is; this is a player who isn't the one asking (the server, for them). */
const asPlayer = (profileId: string): CurrentProfile => ({ status: "incomplete", account: null as unknown as User, profileId: profileId as never, displayName: null });

/** After this request has answered: update this trip's Live Activities. Never waits, never throws. */
export function pushIslands(tripId: string): void {
  if (!apnsReady()) return;
  const task = async () => { try { await sendTripIslands(tripId); } catch (e) { console.error("Live Activity push failed:", e instanceof Error ? e.message : e); } };
  try { after(task); } catch { void task(); }
}

/** One trip: work out each player's island and send what changed. Returns how many were sent. */
export async function sendTripIslands(tripId: string, now = new Date()): Promise<number> {
  if (!apnsReady()) return 0;
  const members = await db().from("golf_trip_members").select("golf_trip_id, profile_id, invitation_status, role").eq("golf_trip_id", tripId).order("created_at");
  if (members.error) return 0;
  const memberRows = (members.data ?? []) as MemberRow[];
  const memberIds = [...new Set(memberRows.map((m) => m.profile_id).filter((id): id is string => !!id))];
  if (!memberIds.length) return 0;
  const tokens = await db().from("live_activity_tokens").select("token, profile_id, kind, bundle_id, golf_trip_id, round_number, last_state, ended").in("profile_id", memberIds);
  if (tokens.error) return 0; // live_activity_push.sql not run yet
  const rows: IslandTokenRow[] = ((tokens.data ?? []) as TokenRecord[])
    .filter((t) => isBundleId(t.bundle_id) && (t.kind === "start" || t.golf_trip_id === tripId))
    .map((t) => ({ token: t.token, profileId: t.profile_id, kind: t.kind, bundleId: t.bundle_id as IslandTokenRow["bundleId"], tripId: t.golf_trip_id, round: t.round_number, lastState: t.last_state, ended: t.ended }));
  if (!rows.some((r) => r.kind === "start" || !r.ended)) return 0;

  const [trip, setup] = await Promise.all([
    db().from("golf_trips").select("id, time_zone").eq("id", tripId).maybeSingle(),
    db().from("golf_trip_setup").select("settings, basis").eq("golf_trip_id", tripId).maybeSingle(),
  ]);
  const basis = (setup.data as { basis?: { rounds?: unknown } } | null)?.basis;
  if (trip.error || !trip.data || setup.error || !setup.data || !validSetup(setup.data.settings) || !basis || !Array.isArray(basis.rounds)) return 0;
  const zone = (trip.data as { time_zone: string | null }).time_zone;
  const nowLocal = localNow(isTimeZone(zone) ? zone : DEFAULT_TRIP_TIME_ZONE, now);
  const values = setup.data.settings as Record<string, unknown>;
  const placeIds = tripPlaceIds(memberRows);

  const people = [...new Set(rows.map((r) => r.profileId))];
  const view = await getGolfTripForProfile(tripId, asPlayer(people[0]));
  if (view.status !== "ok") return 0;
  // Two rounds in one day (owner 2026-12-24): each player's Live Activity follows their own round.
  const todays = await readTodaysTripScoring(view.trip, people[0], nowLocal.slice(0, 10));
  const snapshot = await loadSavedTripSetup(view.trip);
  const startRound = await startRoundInstalled();
  // The results engine's numbers, like the Golf tab (owner 2026-12-30, one truth). Worked out once per round being
  // played, not once per player: everyone on the same round shares it (only the name differs).
  const inputs = await loadEngineInputs(view.trip, snapshot, people[0], nowLocal.slice(0, 10), todays);
  // A played round couldn't be read: team points would be missing it. Send nothing this time (the phones keep what they
  // show; the next score save or the 5-minute timer tries again).
  if (inputs.notLoaded.length) return 0;
  const engine = { ...inputs, played: [...inputs.played, ...todays] };
  const golfOf = new Map<number, ReturnType<typeof tripGolfView>>();
  const players = new Map<string, MyLiveRound | null>();
  // Every year in the Maroon Masters trip folder gets the maroon card, like the trip page (owner 2026-12-31).
  const mod = await tripModOf(tripId, view.trip.trip.trip_code);
  for (const profileId of people) {
    const live = myScoringToday(todays, profileId), at = live?.roundNumber ?? 0;
    const golf = golfOf.get(at) ?? tripGolfView(view.trip, snapshot.values as Record<string, unknown>, live, profileId, engine);
    golfOf.set(at, golf);
    const me = golf.accepted.find((m) => m.profileId === profileId)?.displayName ?? null;
    players.set(profileId, myLiveRound({
      tripId, tripName: view.trip.trip.name, tripCode: view.trip.trip.trip_code ?? null, mod, meId: profileId, me, rounds: myTripRounds(values, basis as never, placeIds, profileId),
      scoring: live, match: golf.match, structure: golf.structure, setup: snapshot.values as Record<string, unknown>, now, nowLocal, startRound,
    }));
  }

  const plan = planIslandPushes({ tripId, tokens: rows, players, now });
  const sends: IslandSend[] = [...plan.sends];
  for (const start of plan.starts) {
    const claimed = await db().from("push_reminders_sent").insert({ key: start.key });
    if (!claimed.error) sends.push(...start.sends);
  }
  const results = await sendIslandPushes(sends, now);
  const failed = new Set(results.filter((r) => r.outcome === "failed").map((r) => r.token));
  const forget = results.filter((r) => r.outcome === "forget").map((r) => r.token);
  if (forget.length) await db().from("live_activity_tokens").delete().in("token", forget);
  for (const save of plan.saves) {
    if (failed.has(save.token) || forget.includes(save.token)) continue; // try again next time
    await db().from("live_activity_tokens").update({ last_state: save.lastState, ended: save.ended }).eq("token", save.token);
  }
  return results.filter((r) => r.outcome === "sent").length;
}

/** The 5-minute timer: forget Live Activity addresses not seen for 3 days (Apple ends every one within 12 hours). */
export async function forgetOldIslandTokens(now = new Date()): Promise<void> {
  await db().from("live_activity_tokens").delete().eq("kind", "update").lt("last_seen_at", new Date(now.getTime() - 3 * 86_400_000).toISOString());
}

/**
 * Trips with a Live Activity still up on someone's phone (an update address not yet ended). The 5-minute timer checks
 * these too, not only trips with golf today (owner 2026-11-30): a deleted round, or a round nobody submitted that's now
 * in the past, then has nothing to show, so its Live Activity ends instead of hanging on.
 */
export async function tripsWithOpenIslands(): Promise<string[]> {
  const { data, error } = await db().from("live_activity_tokens").select("golf_trip_id").eq("kind", "update").eq("ended", false).not("golf_trip_id", "is", null);
  if (error) return [];
  return [...new Set(((data ?? []) as { golf_trip_id: string }[]).map((r) => r.golf_trip_id))];
}

/** A trip's Live Activities still up, read before the trip is deleted (deleting the trip deletes these addresses too). */
export async function openTripIslands(tripId: string): Promise<TokenRecord[]> {
  if (!apnsReady()) return [];
  const { data, error } = await db().from("live_activity_tokens").select("token, profile_id, kind, bundle_id, golf_trip_id, round_number, last_state, ended")
    .eq("golf_trip_id", tripId).eq("kind", "update").eq("ended", false);
  return error ? [] : (data ?? []) as TokenRecord[];
}

/** Deleting a trip (owner 2026-11-30): end every Live Activity it had up, right away. Never throws. */
export async function endIslands(tokens: TokenRecord[], now = new Date()): Promise<void> {
  const sends: IslandSend[] = [];
  for (const t of tokens) {
    if (!isBundleId(t.bundle_id) || !t.last_state) continue; // Apple wants the last picture with the end
    try { sends.push({ token: t.token, bundleId: t.bundle_id, bigMoment: true, message: { event: "end", state: JSON.parse(t.last_state), dismissAt: now } }); } catch { /* unreadable: Apple ends it within 12 hours */ }
  }
  if (!sends.length) return;
  try { await sendIslandPushes(sends, now); } catch (e) { console.error("Ending Live Activities failed:", e instanceof Error ? e.message : e); }
}
