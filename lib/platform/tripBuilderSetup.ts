import { plannedRounds, tripDates, type GolfTripDraft } from "./golfTripDraft.ts";
import { FORMAT_NAMES, MAX_TRIP_PLAYERS, type SetupValues } from "./savedTripSetup.ts";
import { presetById, type CompetitionTypes, type FormatName } from "./tripFormatPresets.ts";

const TEAM_BY_STRUCTURE: Record<string, CompetitionTypes["team"]> = { "two-teams": "2 Teams", pairs: "Pairs", individual: null };

/**
 * What Trip Builder's competition answers (team structure + format) save into the trip's Settings right after
 * Create, written the way Settings stores them so Settings opens showing the same choices. Null when the group
 * isn't competing. Round keys are `${day from the trip's first day}-${slot}`, like the Golf Schedule.
 */
export function tripBuilderSetupValues(draft: GolfTripDraft): SetupValues | null {
  if (draft.competing !== "yes") return null;
  const dates = tripDates(draft.startDate, draft.endDate);
  const players = Math.min(MAX_TRIP_PLAYERS, Math.max(1, Math.trunc(Number(draft.playerCount)) || 8));
  const preset = presetById(draft.formatPreset);
  const structureTeam = draft.teamStructure && draft.teamStructure in TEAM_BY_STRUCTURE ? TEAM_BY_STRUCTURE[draft.teamStructure] : undefined;
  // The app's builder (owner 2026-12-08): "How are you competing?" Individual · Team · Both, then each round's format.
  const compete = draft.competeType === "individual" || draft.competeType === "team" || draft.competeType === "both" ? draft.competeType : null;
  const team = compete ? (compete === "individual" ? null : structureTeam ?? "2 Teams")
    : preset ? (preset.types.team ? structureTeam ?? preset.types.team : null) : structureTeam ?? null;
  // "How is it won?" (owner 2026-12-10): the individual type picked there (Stroke Play when skipped).
  const pickedIndividual = ["Stroke Play", "Stableford"].includes(draft.individualWinBy ?? "") ? draft.individualWinBy! : "Stroke Play";
  const individual = compete ? (compete === "team" ? null : pickedIndividual)
    : preset ? preset.types.individual : structureTeam === null ? "Stroke Play" : null;

  const rounds = plannedRounds(draft);
  const perDay: Record<number, number> = Object.fromEntries(dates.map((_, index) => [index, 0]));
  const keys: string[] = [];
  for (const round of rounds) {
    const day = round.date ? dates.indexOf(round.date) : round.dayNumber - 1;
    if (day < 0) continue;
    keys.push(`${day}-${perDay[day] ?? 0}`);
    perDay[day] = (perDay[day] ?? 0) + 1;
  }

  const values: SetupValues = {
    dayCount: dates.length, arrivalShift: 0, golfOnArrival: true, golfOnDeparture: true, roundsPerDay: perDay,
    playerTotal: players, localCompetitionType: { individual, team },
  };
  const formatFor = (index: number): FormatName | null => {
    if (compete) {
      if (compete === "individual") return null;
      const picked = draft[`round${index + 1}Format`];
      return (FORMAT_NAMES as readonly string[]).includes(picked ?? "") ? picked as FormatName : null;
    }
    if (draft.formatPreset === "custom") {
      const picked = draft[`round${index + 1}Format`];
      return (FORMAT_NAMES as readonly string[]).includes(picked ?? "") ? picked as FormatName : null;
    }
    return preset && preset.types.team ? preset.formatForRound(index, keys.length) : null;
  };
  const pairs = team === "Pairs";
  if (pairs) values.pairsMode = draft.pairsMode === "score" ? "score" : "match";
  // Team wins by (owner 2026-12-10): Points (left out), Total Strokes or Counting Strokes with its Count.
  if (team === "2 Teams" && (draft.teamWinBy === "strokes" || draft.teamWinBy === "counting" || draft.teamWinBy === "players")) {
    values.teamWinBy = draft.teamWinBy;
    if (draft.teamWinBy === "counting" || draft.teamWinBy === "players") values.teamWinCount = Math.min(8, Math.max(1, Math.trunc(Number(draft.teamWinCount)) || 4));
  }
  const compFormats: Record<string, unknown> = {};
  keys.forEach((key, index) => {
    const format = formatFor(index);
    if (!format) return;
    const counting = format === "Counting Scores"; // no matches; the best 4 scores count to start (owner 2026-12-08)
    // Pairs by score (owner 2026-12-08): no matches, the pairs leaderboard adds up each pair's score.
    const stroke = format === "Stroke Play" || format === "Stableford" || counting || (pairs && draft.pairsMode === "score");
    compFormats[key] = { players, pointsPerMatch: 1, matchType: stroke ? "Stroke Play" : "Match Play", nassau: false, scoring: draft.featureHandicaps === "on" ? "Net" : "Gross", format, ...(counting ? { count: 4 } : {}) };
  });
  if (Object.keys(compFormats).length) values.compFormats = compFormats;
  // Trip features (the builder's last page, owner 2026-12-08), saved the way Settings stores them.
  if (draft.featurePredict === "on" || draft.featurePredict === "off") values.predictSettings = { on: draft.featurePredict === "on", off: [] };
  if (draft.featureStats === "on" || draft.featureStats === "off") values.playerStats = draft.featureStats === "on";
  // Stats per round (owner 2026-12-09): the Golf step's switches. Every round off = Player Stats off; some off = listed.
  const statsOff = rounds.filter((round) => draft[`round${round.number}Stats`] === "off").map((round) => round.number);
  if (statsOff.length && statsOff.length === rounds.length) values.playerStats = false;
  else if (statsOff.length) values.roundStats = Object.fromEntries(statsOff.map((n) => [String(n), false]));
  if (draft.featureSkins === "on" || draft.featureSkins === "off") {
    values.skinsOn = draft.featureSkins === "on";
    if (draft.featureSkins === "on") values.skinsScoring = draft.featureHandicaps === "on" ? "Net" : "Gross";
  }
  return values;
}
