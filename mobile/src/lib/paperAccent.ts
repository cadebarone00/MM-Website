/**
 * A Predict glass box's corner glow (owner 2026-12-24): which top corner it sits in, and the trip's colour or gold.
 * (The file is named for the cream "paper" boxes the owner tried first that day and dropped for the glass look.)
 */
export type PaperAccent = { corner: "left" | "right"; tone: "primary" | "gold"; /** The box's place in the list: its glow moves in its own way (direction, starting place). */ seed: number };

// Always the right corner (owner 2026-12-24: "fixed to a corner right"); the colour alternates box to box.
const CYCLE: Omit<PaperAccent, "seed">[] = [{ corner: "right", tone: "primary" }, { corner: "right", tone: "gold" }];

/** A box's accent from its place in the list: always the same for that place, and never the same as the box before it. */
export function accentFor(index: number): PaperAccent {
  const place = Math.abs(Math.trunc(index));
  return { ...CYCLE[place % CYCLE.length], seed: place };
}
