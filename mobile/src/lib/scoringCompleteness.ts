export function allScoresEntered(people: { strokes: (number | null)[] }[], range: [number, number]): boolean {
  return people.length > 0 && people.every(person => {
    for (let hole = range[0]; hole < range[1]; hole++) {
      const score = person.strokes[hole];
      if (score == null || !Number.isInteger(score) || score < 1 || score > 20) return false;
    }
    return true;
  });
}
