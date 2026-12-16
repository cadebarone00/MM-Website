import { courseDisplayName } from "./courseDisplayName.ts";
import { tvFromWatch } from "./liveTvFromWatch.ts";
import { toParText } from "./liveTv.ts";
import type { WatchView } from "./watchView.ts";

/** Display only scores already exposed by the authorized spectator view. */
export function boardEventScores(view: WatchView, today: string): string[] {
  const board = tvFromWatch(view, today);
  const matches = (board.match?.matches ?? []).filter(m => m.score).map(m => `${m.left} VS ${m.right}  ${m.leader === "left" ? m.left + " " : m.leader === "right" ? m.right + " " : ""}${m.score}  ${m.middle}`);
  if (view.kind === "trip") {
    const scoring = view.trip.scoring;
    const par = scoring?.pars?.pars;
    if (!scoring || !par || par.length !== 18) return matches;
    const rounds = view.trip.savedTrip.rounds.filter(r => r.playDate === today);
    const courses = new Set(rounds.map(r => r.courseName?.trim()).filter((name): name is string => !!name));
    const currentCourse = rounds.find(r => r.roundNumber === scoring.roundNumber)?.courseName?.trim() ? courseDisplayName(rounds.find(r => r.roundNumber === scoring.roundNumber)?.courseName) : undefined;
    const course = courses.size > 1 && currentCourse ? `  ${currentCourse}` : "";
    const scores = scoring.groups.flatMap(g => g.players.map(p => {
      const entries = scoring.entries.filter(e => e.scoredProfileId === p.profileId && e.enteredByProfileId === p.profileId && e.strokes !== null && e.hole >= 1 && e.hole <= 18);
      if (!entries.length) return null;
      const total = entries.reduce((sum, e) => sum + e.strokes! - par[e.hole - 1], 0);
      return `${p.displayName}${course}  GROSS ${toParText(total)}  ${entries.length === 18 ? "F" : `THRU ${entries.length}`}`;
    })).filter((s): s is string => s !== null);
    return [...matches, ...scores];
  }
  const individuals = (board.individual ?? []).filter(p => p.total !== null).map(p => `${p.name}  ${toParText(p.total)}  ${p.thru === "F" ? "F" : `THRU ${p.thru}`}`);
  return [...matches, ...individuals];
}
