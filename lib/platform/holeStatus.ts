/**
 * Hole status on the round sheet (owner 2026-12-30, docs/superpowers/specs/2026-12-30-scoring-one-system-design.md).
 * One row of a scorecard (my own score, or the player I keep score for), one status per hole:
 *   - "agreed" (green): my number is saved on the server and the other phone has the same number.
 *   - "mismatch" (red): both phones have a number and they differ.
 *   - "open" (grey): anything else. Not entered, entered but not sent yet, or the other phone hasn't entered it.
 * Pure rules, shared by Trips and Play. Submit Round needs every hole in play "agreed" on every row.
 */
export type HoleStatus = "agreed" | "mismatch" | "open";

/** One hole checked against the other phone. `sent` = my number for it is saved on the server (nothing waiting to send). */
export function attestStatus(mine: number | null | undefined, theirs: number | null | undefined, sent: boolean): HoleStatus {
  if (mine == null || theirs == null || !sent) return "open";
  return mine === theirs ? "agreed" : "mismatch";
}

/** A round with no attesting: a hole is done once it is entered and saved on the server. Never red. */
export const savedStatus = (mine: number | null | undefined, sent: boolean): HoleStatus => (mine != null && sent ? "agreed" : "open");

export type RowStatus = {
  /** 18 long, by hole index. Holes outside the round's range are "open" and never judged. */
  holes: HoleStatus[];
  /** Hole numbers (1 to 18) in play that disagree. */
  mismatch: number[];
  /** Hole numbers in play that aren't agreed yet and aren't a mismatch. */
  open: number[];
  /** Every hole in play is agreed. */
  done: boolean;
};

/** A row's statuses, judged only on the holes being played (`range` = hole indexes [from, to)). */
export function rowStatus(statuses: HoleStatus[], range: [number, number]): RowStatus {
  const holes: HoleStatus[] = Array.from({ length: 18 }, (_, h) => (h >= range[0] && h < range[1] ? statuses[h] ?? "open" : "open"));
  const inPlay = Array.from({ length: Math.max(0, range[1] - range[0]) }, (_, i) => range[0] + i);
  const mismatch = inPlay.filter((h) => holes[h] === "mismatch").map((h) => h + 1);
  const open = inPlay.filter((h) => holes[h] === "open").map((h) => h + 1);
  return { holes, mismatch, open, done: inPlay.length > 0 && mismatch.length === 0 && open.length === 0 };
}

const holesWords = (holes: number[]) => (holes.length === 1 ? `hole ${holes[0]}` : `holes ${holes.slice(0, -1).join(", ")} and ${holes[holes.length - 1]}`);
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The one line under the card for a row: "Verified", "Holes 6 and 14 don't match", or "Not finished: holes 3 and 4". */
export function rowStatusLine(row: RowStatus): { text: string; tone: "good" | "bad" | "quiet" } {
  if (row.done) return { text: "Verified", tone: "good" };
  if (row.mismatch.length) return { text: `${capital(holesWords(row.mismatch))} ${row.mismatch.length === 1 ? "doesn't" : "don't"} match`, tone: "bad" };
  return { text: row.open.length ? `Not finished: ${holesWords(row.open)}` : "Not finished", tone: "quiet" };
}

/** A hole chip on the round sheet, over every row I keep: red if any row disagrees, green if every row agrees, else nothing. */
export function chipStatus(rows: RowStatus[], hole: number): "mismatch" | "agreed" | null {
  if (!rows.length) return null;
  if (rows.some((row) => row.holes[hole] === "mismatch")) return "mismatch";
  return rows.every((row) => row.holes[hole] === "agreed") ? "agreed" : null;
}
