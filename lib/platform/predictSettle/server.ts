import "server-only";
import type { SavedGolfTrip } from "../golfTripCreate.ts";
import type { Market } from "../predictBets.ts";
import { poolsFor } from "../predictPools.ts";
import type { TripSetupSnapshot } from "../savedTripSetup.ts";
import { loadPlayedRounds } from "../tripResults/server.ts";
import type { TripRoundScoring } from "../tripScoring.ts";
import { settleFacts } from "./fromTrip.ts";
import { shadowDiffs } from "./shadow.ts";

/**
 * The settler in shadow on a real trip (owner 2026-12-30, the safe way to switch Predict onto the truths): after the
 * odds are worked out, grade the finished pools from the real submitted cards and LOG where that differs from today's
 * grading. It pays nothing, saves nothing and changes no odds. Returns the log line ("" = nothing to say). Never throws.
 *
 * `finished`: lib/platform/roundState's answer per round index (roundState/server.ts loadRoundsFinished); null = it
 * couldn't be read, so there is nothing to compare. `pars`: each Predict round's par.
 */
/** The most the shadow may add to an odds refresh. It runs inside the refresh's own time and its hold on the trip, so a slow read must never keep either waiting (review 2026-12-31). */
const SHADOW_LIMIT_MS = 5000;

export async function predictShadow(input: Parameters<typeof shadow>[0]): Promise<string> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<string>((resolve) => { timer = setTimeout(() => resolve(`predict shadow ${input.trip.trip.id}: skipped, took longer than ${SHADOW_LIMIT_MS / 1000} seconds`), SHADOW_LIMIT_MS); });
  try { return await Promise.race([shadow(input), late]); } finally { clearTimeout(timer); }
}

async function shadow(input: { trip: SavedGolfTrip; snapshot: TripSetupSnapshot; viewerId: string; today: string; live: TripRoundScoring | null;
  finished: boolean[] | null; markets: Market[]; pars: number[][]; /** Predict's setup.net: a net trip. */ net?: boolean }): Promise<string> {
  try {
    const { trip, finished } = input;
    if (!finished?.some(Boolean)) return "";
    const live = input.live ? [input.live] : [];
    // Read fresh, cards only (no handicap inputs, nothing kept): the settler must see the cards as they are now.
    const loaded = await loadPlayedRounds(trip, input.viewerId, input.today, live.map((r) => r.roundNumber));
    if (loaded.notLoaded.length) return `predict shadow ${trip.trip.id}: skipped, rounds ${loaded.notLoaded.join(", ")} could not be read`;
    const facts = settleFacts({
      rounds: input.pars.length, finished, scoring: [...loaded.played, ...live], par: input.pars,
      // The players Predict prices: accepted members (savedTripPresentation.ts), by display name.
      names: Object.fromEntries(trip.members.flatMap((m) => (m.profileId && m.invitationStatus === "accepted" ? [[m.profileId, m.displayName] as const] : []))),
      net: input.net,
      withdrawn: Object.fromEntries((trip.withdrawals ?? []).map((w) => [w.profileId, w.round])),
    });
    const diffs = shadowDiffs(input.markets.flatMap(poolsFor), facts);
    if (!diffs.length) return "";
    const show = (d: (typeof diffs)[number]) => `${d.key} today=${JSON.stringify(d.today)} settler=${JSON.stringify(d.settler)}`;
    return `predict shadow ${trip.trip.id}: ${diffs.length} differences; ${diffs.slice(0, 8).map(show).join(" | ")}`;
  } catch (e) {
    return `predict shadow failed: ${e instanceof Error ? e.message : String(e)}`;
  }
}
