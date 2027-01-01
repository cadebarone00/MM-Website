import type { SavedGolfTrip } from "./golfTripCreate.ts";
import type { TripSetupSnapshot } from "./savedTripSetup.ts";
import type { TripRoundScoring } from "./tripScoring.ts";
import { memberPlaceIds } from "./predictFromSaved.ts";
import { tripRoundMatches } from "./tripRoundMatches.ts";
import { tripSchedule } from "./tripScheduleView.ts";
import { defaultRoundComp, type RoundCompSettings } from "./roundCompetition.ts";
import { courseHandicap, strokesReceived } from "./roundGames.ts";
import { selectionTeamsFrom } from "./matchSelectionSetup.ts";
import { matchResult } from "./tripResults/matches.ts";
import { DEFAULT_PAR, SHARED_BALL_FORMATS } from "./tripResults/types.ts";

/** `rating` / `slope`: null when the round's tee has none saved; the course handicap is then the handicap index itself
 *  (roundGames `courseHandicap`), so players still get their strokes on the hardest holes (Lane 3, owner 2026-12-30). */
export type BoardNetInputs = { par: number[]; rating: number | null; slope: number | null; strokeIndex: number[]; handicapById: Record<string, number> };

/** Gross match results from entered scores, including an unambiguous shared team ball. */
export function boardTripMatches(trip: SavedGolfTrip, setup: TripSetupSnapshot, scoring: TripRoundScoring, net?: BoardNetInputs | null): string[] {
  const values = setup.values as Record<string, unknown>;
  const slot = tripSchedule(values, setup.basis).slots.find(s => s.number === scoring.roundNumber);
  if (!slot || (values.compRounds as Record<string, boolean> | undefined)?.[slot.key] === false) return [];
  const comp = (values.compFormats as Record<string, RoundCompSettings> | undefined)?.[slot.key] ?? defaultRoundComp(0);
  if (comp.matchType !== "Match Play" || !["Singles", "Fourball", "Shamble", "Scramble", "Alternate Shot", "Chapman"].includes(comp.format)) return [];
  const names = new Map(trip.members.filter(m => m.profileId && (m.role === "organizer" || m.invitationStatus === "accepted")).map(m => [m.profileId!, m.displayName]));
  const pairs = tripRoundMatches(values, setup.basis, scoring.roundNumber, memberPlaceIds(trip.members));
  const places = memberPlaceIds(trip.members);
  const rawTeams = values.submittedTeams;
  const completeTeams = Array.isArray(rawTeams) && rawTeams.length === 2 && rawTeams.every(team => Array.isArray(team) && team.length > 0 && team.every(index => Number.isInteger(index) && !!places[index])) && new Set(rawTeams.flat()).size === rawTeams.flat().length;
  const teams = completeTeams ? selectionTeamsFrom(values, places.map(id => id ?? "")) : null;
  return pairs.flatMap(pair => {
    const count = comp.format === "Singles" ? 1 : 2;
    if (pair.a.length !== count || pair.b.length !== count) return [];
    const all = [...pair.a, ...pair.b];
    const group = scoring.groups.find(g => all.every(id => g.players.some(p => p.profileId === id)));
    if (!group || all.some(id => !names.has(id))) return [];
    const left = pair.a.map(id => names.get(id)).join(" / "), right = pair.b.map(id => names.get(id)).join(" / ");
    const start = group.startHole ?? 1;
    if (!Number.isInteger(start) || start < 1 || start > 18) return [];
    const sharedBall = SHARED_BALL_FORMATS.has(comp.format);
    const teamFor = (ids: string[]) => teams?.rosters.find(roster => ids.every(id => roster.includes(id))) ?? null;
    const leftRoster = sharedBall ? teamFor(pair.a) : pair.a, rightRoster = sharedBall ? teamFor(pair.b) : pair.b;
    const needed = [...(leftRoster ?? []), ...(rightRoster ?? [])];
    const canNet = !!net && !!leftRoster && !!rightRoster && (!sharedBall || leftRoster !== rightRoster) && net.par.length === 18 && net.strokeIndex.length === 18 && needed.every(id => Number.isFinite(net.handicapById[id]));
    const modes: ("Gross" | "Net")[] = [...(comp.scoring !== "Net" ? ["Gross" as const] : []), ...(comp.scoring !== "Gross" && canNet ? ["Net" as const] : [])];
    return modes.flatMap(mode => {
    const course = net && { par: net.par, rating: net.rating, slope: net.slope, strokeIndex: net.strokeIndex };
    const strokes = mode === "Net" && course && net ? new Map(all.map(id => [id, strokesReceived(courseHandicap(net.handicapById[id], course, [0, 18]), course, [0, 18])])) : null;
    const teamStrokes = (ids: string[]) => mode === "Net" && sharedBall && course && net
      ? strokesReceived(courseHandicap(ids.reduce((sum, id) => sum + net.handicapById[id], 0) / ids.length, course, [0, 18]), course, [0, 18]) : null;
    const leftTeamStrokes = teamStrokes(leftRoster ?? []), rightTeamStrokes = teamStrokes(rightRoster ?? []);
    const result = matchResult({
      rules: { round: scoring.roundNumber, inCompetition: true, format: comp.format, matchType: "Match Play", pointsPerMatch: comp.pointsPerMatch ?? 1, nassau: false, scoring: comp.scoring, par: DEFAULT_PAR },
      index: 0, a: pair.a, b: pair.b, scoring, mode: mode === "Net" ? "net" : "gross", startHole: start,
      strokes: strokes ? Object.fromEntries(strokes) : null,
      sideStrokes: leftTeamStrokes && rightTeamStrokes ? [leftTeamStrokes, rightTeamStrokes] : null,
    });
    const { lead, finished, thru: played, text } = result;
    if (!played) return [];
    const leader = lead > 0 ? left : lead < 0 ? right : "";
    return [`${left} VS ${right}  ${mode === "Net" && sharedBall ? "EST NET" : mode.toUpperCase()}  ${leader ? leader + " " : ""}${text}  ${finished ? "F" : `THRU ${played}`}`];
    });
  });
}
