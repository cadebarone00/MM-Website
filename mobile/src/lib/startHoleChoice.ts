/**
 * Starting Hole in round setup (owner 2026-12-30): Hole 1, Hole 10 or Shotgun (any hole, picked with plus / minus).
 * Pure helpers for the Play setup page and a trip round's Holes sheet.
 */
export type StartChoice = "1" | "10" | "shotgun";

/** Which of the three choices a saved start hole is: 1 (or none saved) and 10 are their own, anything else is a Shotgun hole. */
export const startChoiceOf = (hole: number | undefined): StartChoice => (hole === undefined || hole === 1 ? "1" : hole === 10 ? "10" : "shotgun");

/** Plus / minus in the Shotgun pop-up: around the course, 18 → 1 and 1 → 18. */
export const stepShotgunHole = (hole: number, by: 1 | -1): number => ((hole - 1 + by + 18) % 18) + 1;

/** The hole the Shotgun pop-up opens on: the saved Shotgun hole, else 2 (1 and 10 have their own buttons). */
export const shotgunOpensOn = (hole: number | undefined): number => (startChoiceOf(hole) === "shotgun" ? (hole as number) : 2);

/** The setup row's title: "18 Holes | Starting Hole 7". */
export const startHoleTitle = (hole: number | undefined): string => `18 Holes | Starting Hole ${hole ?? 1}`;

/** Under the choice: the order a round from hole N is played in, or null from hole 1. */
export const startHoleNote = (hole: number | undefined): string | null =>
  hole === undefined || hole === 1 ? null : `You'll play ${hole} through 18, then 1 through ${hole - 1}.`.replace("play 18 through 18,", "play 18,");
