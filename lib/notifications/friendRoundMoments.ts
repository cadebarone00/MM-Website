import { toParLabel } from "../platform/liveRounds.ts";

/** Friends' live rounds pushes, the pure parts (friendRoundPushes.ts sends them). */
export type Moment = "ace" | "eagle";

/** A hole-in-one, or eagle or better (albatross uses the eagle words). */
export function momentFor(par: number, strokes: number | null): Moment | null {
  if (strokes === null) return null;
  if (strokes === 1) return "ace";
  return strokes <= par - 2 ? "eagle" : null;
}

/** An ace always counts; an eagle only when the pars are real (not a trip round's par-4 guess). */
export function momentAllowed(moment: Moment, parsKnown: boolean): boolean {
  return moment === "ace" || parsKnown;
}

/** The dedupe key saved in friend_round_pushes_sent.event. */
export function pushEventKey(kind: "start" | "finish" | { hole: number }): string {
  return typeof kind === "string" ? kind : `moment:${kind.hole}`;
}

/** Approved copy (spec / catalog friendRoundMoment); the ace has its own words. */
export function momentWords(moment: Moment, player: string, hole: number, course: string): { title: string; body: string } {
  return moment === "ace" ? { title: `Hole-in-one! ${player} aced ${hole}`, body: course } : { title: `${player} made eagle on ${hole}!`, body: course };
}

/** {Score} and {ToPar} for the finished push, from the scored holes' strokes and pars. */
export function finishedWords(strokes: number[], pars: number[]): { Score: string; ToPar: string } {
  const total = strokes.reduce((a, b) => a + b, 0);
  return { Score: String(total), ToPar: toParLabel(total - pars.reduce((a, b) => a + b, 0)) };
}
