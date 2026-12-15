import { sampleTripPage } from "@/lib/dev/sampleTripPage";
import { matchDraftRounds } from "@/lib/platform/matchDraft";

export type SimulatorFormat = "Singles" | "Fourball" | "Alternate Shot";
export type SimulatorMethod = "Response" | "Ranks" | "Randomized" | "Manual";

/** A fresh fictional trip (the 6-round simulator trip) with independent rooms for its match play rounds. */
/** `grouped` (Match Selection boxes, 2026-12-05 spec): every round in one box instead of a selection per round. Manual is box-only. */
export function sampleMatchSelection(players: number, format: SimulatorFormat, method: SimulatorMethod, today: string, now: string, grouped = false) {
  const page = sampleTripPage({ competition: "team", players, moment: { kind: "weekBefore" }, seed: 1, predict: false, stats: false, teamColors: ["maroon", "white"], viewAs: "organizer", today, now });
  const values = page.setupSnapshot.values;
  const formats = values.compFormats as Record<string, Record<string, unknown>>;
  page.setupSnapshot.values = { ...values, compFormats: Object.fromEntries(Object.entries(formats).map(([key, settings]) => [key, { ...settings, format }])),
    allRoundsMatch: { method: "Match Draft", draftType: method, date: today, time: "12:00" }, matchPerRound: false,
    ...(grouped || method === "Manual" ? { matchSelectionBoxes: [{ id: "b1", method: method === "Manual" ? "Manual" : "Match Draft", draftType: method === "Manual" ? null : method, firstTeam: 0,
      rounds: Object.keys(formats), date: today, time: "12:00" }] } : {}),
    draftCaptains: { "0": page.savedTrip.members[0].profileId, "1": page.savedTrip.members[1].profileId }, teeMatches: {}, teePlayers: {} };
  const basis = page.setupSnapshot.basis.rounds.map(round => ({ number: round.roundNumber, date: round.playDate ?? "", course: round.courseName ?? "" }));
  return { page, rounds: matchDraftRounds(page.setupSnapshot.values, basis, players) };
}
