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
  for (let i = range[0]; i < range[1]; i++) if (strokes[i] != null && putts[i] != null && putts[i]! > strokes[i]!) holes.push(i + 1);
  return holes;
}
