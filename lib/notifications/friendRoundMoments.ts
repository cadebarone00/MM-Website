import { toParLabel } from "../platform/liveRounds.ts";

/** Friends' live rounds pushes, the pure parts (friendRoundPushes.ts sends them). */

/** The dedupe key saved in friend_round_pushes_sent.event. */
export function pushEventKey(kind: "start" | "finish"): string {
  return kind;
}

/** "a 76" / "an 82": "an" when the number is said starting with a vowel sound (8, 11, 18, 80–89, 800s). */
export function withArticle(score: number): string {
  const said = String(score);
  return `${said.startsWith("8") || score === 11 || score === 18 ? "an" : "a"} ${said}`;
}

/** {Score}, {A Score} and {ToPar} for the finished push, from the scored holes' strokes and pars. */
export function finishedWords(strokes: number[], pars: number[]): { Score: string; "A Score": string; ToPar: string } {
  const total = strokes.reduce((a, b) => a + b, 0);
  return { Score: String(total), "A Score": withArticle(total), ToPar: toParLabel(total - pars.reduce((a, b) => a + b, 0)) };
}
