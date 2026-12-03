import { sampleTripPage } from "@/lib/dev/sampleTripPage";
import { matchDraftRounds } from "@/lib/platform/matchDraft";

export type SimulatorFormat = "Singles" | "Fourball" | "Alternate Shot";
export type SimulatorMethod = "Response" | "Ranks" | "Randomized";

/** A fresh fictional trip with independent rooms for its three rounds. */
export function sampleMatchSelection(players: number, format: SimulatorFormat, method: SimulatorMethod, today: string, now: string) {
  const page = sampleTripPage({ competition: "team", players, state: "scheduled", seed: 1, predict: false, stats: false, teamColors: ["maroon", "white"], viewAs: "organizer", today, now });
  const values = page.setupSnapshot.values;
  const formats = values.compFormats as Record<string, Record<string, unknown>>;
  page.setupSnapshot.values = { ...values, compFormats: Object.fromEntries(Object.entries(formats).map(([key, settings]) => [key, { ...settings, format }])),
    allRoundsMatch: { method: "Match Draft", draftType: method, date: today, time: "12:00" }, matchPerRound: false,
    draftCaptains: { "0": page.savedTrip.members[0].profileId, "1": page.savedTrip.members[1].profileId }, teeMatches: {}, teePlayers: {} };
  const basis = page.setupSnapshot.basis.rounds.map(round => ({ number: round.roundNumber, date: round.playDate ?? "", course: round.courseName ?? "" }));
  return { page, rounds: matchDraftRounds(page.setupSnapshot.values, basis, players) };
}
