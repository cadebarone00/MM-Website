/** A press replaces the winner's point for the previous hole once the next hole is played. */
export type PressSide = "a" | "b";
export type PressHole = { a: readonly number[]; b: readonly number[]; press: boolean };
export type PressResult = {
  holes: { winner: PressSide | null; margin: number; points: number | null; pressed: boolean }[];
  a: number;
  b: number;
  pending: boolean;
  /** A large lead never ends the match early. */
  complete: boolean;
};

/** Gross scores are supplied; each side must have one or two scores. */
export function scorePressMatch(input: readonly PressHole[], totalHoles: number): PressResult {
  if (!Number.isInteger(totalHoles) || totalHoles < 1 || input.length > totalHoles) throw new Error("Invalid scheduled hole count.");
  let players: number | undefined;
  const holes: PressResult["holes"] = [];
  for (const [index, hole] of input.entries()) {
    if (hole.press && index === totalHoles - 1) throw new Error("The final hole cannot be pressed.");
    if (![1, 2].includes(hole.a.length) || hole.a.length !== hole.b.length ||
        (players !== undefined && players !== hole.a.length) ||
        [...hole.a, ...hole.b].some(score => !Number.isInteger(score) || score < 1)) {
      throw new Error("Each side must have the same number of valid scores throughout the match.");
    }
    players = hole.a.length;
    const bestA = Math.min(...hole.a), bestB = Math.min(...hole.b);
    const winner: PressSide | null = bestA === bestB ? null : bestA < bestB ? "a" : "b";
    if (hole.press && winner === null) throw new Error("Only the winner of a hole can press it.");
    const margin = winner === "a" ? Math.max(...hole.b) - bestA : winner === "b" ? Math.max(...hole.a) - bestB : 0;
    const previous = holes.at(-1);
    if (previous?.pressed) {
      previous.points = winner === null ? 0 : winner === previous.winner ? previous.margin : -1;
    }
    holes.push({ winner, margin, points: winner === null ? 0 : hole.press ? null : 1, pressed: hole.press });
  }
  let a = 0, b = 0;
  for (const hole of holes) {
    if (hole.points == null || hole.winner === null) continue;
    const recipient = hole.points < 0 ? (hole.winner === "a" ? "b" : "a") : hole.winner;
    if (recipient === "a") a += Math.abs(hole.points); else b += Math.abs(hole.points);
  }
  return { holes, a, b, pending: holes.at(-1)?.points === null, complete: input.length === totalHoles };
}
