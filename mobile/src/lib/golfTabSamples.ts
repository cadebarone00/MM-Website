import { simulatorRoundLive, simulatorTripData, type SimulatorTripData } from "@/lib/dev/golfTripSimulatorData";
import { sampleTripStatsView } from "@/lib/dev/sampleTripRounds";
import type { SimulatorConfig } from "@/lib/dev/simulator";
import type { GolfTripDraft } from "@/lib/platform/golfTripDraft";
import type { CompetitionStructure } from "@/lib/platform/golfTripNavigation";
import { GOLF_MATCH_PREVIEW, GOLF_TRIP_MOCK_DRAFT, type GolfMatchPreview } from "@/lib/platform/golfTripPreviewFixture";

/**
 * Building blocks → Golf tab simulator: a made-up trip for the app's Golf tab, from the same generator as the website's
 * /dev simulator (lib/dev/golfTripSimulatorData.ts randomMockTrip + withRoundState). Same picks = same trip every time.
 */
export type GolfSampleCompetition = "team" | "indi" | "both" | "none";
export type GolfSampleState = "scheduled" | "live" | "roundEnd" | "between" | "complete";
export type GolfSampleOptions = {
  competition: GolfSampleCompetition; players: number; state: GolfSampleState; seed: number;
  predict: boolean; stats: boolean; teamColors: [string | null, string | null];
};
export type GolfSample = {
  match: GolfMatchPreview; schedule: GolfTripDraft; structure: CompetitionStructure; viewerName: string | null; roundLive: boolean;
  setup: Record<string, unknown>; tripStats: ReturnType<typeof sampleTripStatsView> | undefined;
  games: { tripId: string; meId: string; group: { profileId: string; name: string }[]; organizerGames: undefined };
};

export const SAMPLE_TEAM_NAMES: [string, string] = ["Maroon", "White"];

export function golfTabSample(options: GolfSampleOptions): GolfSample {
  const mock = { preview: GOLF_TRIP_MOCK_DRAFT, previewMatch: GOLF_MATCH_PREVIEW } as SimulatorTripData;
  const config = {
    source: "mock",
    state: { competition: options.competition === "none" ? "no" : "yes", format: "source", playerCount: options.players, roundStatus: options.state,
      loading: "off", opponentCard: "match", viewAs: "sample", seed: options.seed },
  } as SimulatorConfig;
  const data = simulatorTripData(mock, mock, config);
  const generated = data.previewMatch ?? GOLF_MATCH_PREVIEW;
  // The two teams read as the real trip's (Maroon / White) instead of the fixture's sample team names.
  const match: GolfMatchPreview = { ...generated, sides: [{ ...generated.sides[0], name: SAMPLE_TEAM_NAMES[0] }, { ...generated.sides[1], name: SAMPLE_TEAM_NAMES[1] }] };
  const schedule = data.preview ?? GOLF_TRIP_MOCK_DRAFT;
  const names = match.leaderboard.map((row) => row.golfer.name);
  return {
    match, schedule,
    structure: { individual: options.competition === "indi" || options.competition === "both", team: options.competition === "team" || options.competition === "both" },
    viewerName: names[0] ?? null,
    roundLive: simulatorRoundLive(options.state, match),
    setup: { teamColors: options.teamColors, playerStats: options.stats, teamNames: SAMPLE_TEAM_NAMES },
    // Stats: the website simulator's sample rounds (3 courses, every player); before the first round, no cards yet.
    tripStats: !options.stats ? undefined : options.state === "scheduled" ? { players: [], trip: null, rounds: [] }
      : sampleTripStatsView(match.leaderboard.map((row, i) => ({ id: row.golfer.name, name: row.golfer.name, hcp: Number(row.golfer.hcp) || 4 + (i % 12) }))),
    games: { tripId: `sample-${options.seed}`, meId: names[0] ?? "me", group: names.slice(0, 4).map((name) => ({ profileId: name, name })), organizerGames: undefined },
  };
}
