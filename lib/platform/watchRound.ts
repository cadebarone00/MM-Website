import type { GolfMatchPreview } from "./golfTripPreviewFixture.ts";
import type { SavedGolfTrip } from "./golfTripCreate.ts";
import type { TripSetupSnapshot } from "./savedTripSetup.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import type { BoardNetInputs } from "./boardTripMatches.ts";
import { tripGolfView } from "./tripHome.ts";

/** Balata Live: the trip's real results for watchers (project_specs.md "Balata Live scores"). Pure. */

/** The leaderboard, matches and team score exactly as the trip's own Golf tab works them out, without anyone's handicap. */
export function watchedResults(trip: SavedGolfTrip, setup: TripSetupSnapshot, scored: TripRoundScoring[], shown: number | null, netInputs: Record<number, BoardNetInputs>): GolfMatchPreview {
  const live = scored.find((s) => s.roundNumber === shown) ?? null;
  const { match } = tripGolfView(trip, setup.values as Record<string, unknown>, live, "", { played: scored.filter((s) => s !== live), netInputs, snapshot: setup });
  return { ...match, ...(match.skins ? { skins: match.skins.map((skins) => ({ ...skins, handicaps: undefined })) } : {}) };
}
