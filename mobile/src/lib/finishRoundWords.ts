/**
 * Finish Round's words (owner 2026-12-31). The one button's label grows with what it finishes: the round; the round and
 * its day (the day's last or only round); the round, the day and the trip (the trip's last round). Pure, tested.
 */
export type FinishStep = "round" | "day" | "trip";

export const finishButtonLabel = (step: FinishStep): string =>
  step === "trip" ? "Finish Round, Day and Trip" : step === "day" ? "Finish Round and Day" : "Finish Round";

/** "Ann", "Ann and Bo", "Ann, Bo and Cy", "Ann, Bo and 3 more". */
export function namesList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length <= 3) return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}

/** What the organizer is told before finishing. `waiting` = the players whose card is still out. */
export function finishWarning(round: number, step: FinishStep, waiting: string[]): string {
  const official = step === "trip" ? `Round ${round}, the day and the trip become official` : step === "day" ? `Round ${round} and the day become official` : `Round ${round} becomes official`;
  const pays = `${official}: results lock and Predict pays out.`;
  if (!waiting.length) return pays;
  const cards = waiting.length === 1 ? `${waiting[0]}'s card is still out. It closes as it stands` : `${namesList(waiting)} still have cards out. They close as they stand`;
  return `${cards}, and any unfinished match goes to whoever is ahead (level = halved).\n\n${pays}`;
}

/** The line in Home's box. */
export function finishHeadline(round: number, waiting: string[]): string {
  if (!waiting.length) return `All cards are in for Round ${round}`;
  return waiting.length === 1 ? `Round ${round}: ${waiting[0]}'s card is still out` : `Round ${round}: ${waiting.length} cards are still out`;
}
