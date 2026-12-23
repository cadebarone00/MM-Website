/**
 * Trip round setup (owner 2026-12-23: "it should just go off the scorecard"): an existing round that has no pars yet
 * takes them from the course scorecard (our course library or the course API), so the organizer never has to type
 * them to save tee times. Returns the pars to use, or null to leave the current ones alone (saved or typed pars always
 * win; a scorecard without all 18 holes fills nothing).
 */
export function parsFromScorecard(current: (number | null)[], scorecard: number[]): number[] | null {
  if (scorecard.length !== 18) return null;
  return current.every((par) => par === null) ? scorecard : null;
}
