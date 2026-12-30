import { puttsFit } from "@/lib/platform/stats/hole";
export function allScoresEntered(people: { strokes: (number | null)[] }[], range: [number, number]): boolean {
  return people.length > 0 && people.every(person => {
    for (let hole = range[0]; hole < range[1]; hole++) {
      const score = person.strokes[hole];
      if (score == null || !Number.isInteger(score) || score < 1 || score > 20) return false;
    }
    return true;
  });
}

/** Holes where recorded putts exceed the golfer's total strokes. */
export function inconsistentPuttHoles(strokes: (number | null)[], putts: (number | null)[], range: [number, number]): number[] {
  const holes: number[] = [];
  // Putts must be LOWER than the score (the one rule, puttsFit; owner 2026-12-30: equal used to pass).
  for (let i = range[0]; i < range[1]; i++) if (strokes[i] != null && putts[i] != null && !puttsFit(strokes[i]!, putts[i]!)) holes.push(i + 1);
  return holes;
}

/** Entries to record when a player submits the displayed default par. */
export function defaultParEntries(people: { key: string; strokes: (number | null)[] }[], hole: number, par: number): { key: string; strokes: number }[] {
  if (!Number.isInteger(par) || par < 1 || par > 20) return [];
  return people.filter(person => person.strokes[hole] == null).map(person => ({ key: person.key, strokes: par }));
}
